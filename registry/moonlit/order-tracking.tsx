"use client";

import { CalendarClock, Check, Phone, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./button";
import { CopyButton } from "./copy-button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select";
import "./moonlit.css";
import "./block.css";
import "./order-tracking.css";

/*
 * Order tracking that remembers what it told you.
 *
 * A tracker shows its latest guess, and quietly forgets the one before. This keeps every one of them, one under
 * another on the same days, so the first vague promise can be seen narrowing to an hour. When one is broken it says
 * so, and stays. When the parcel comes, a line goes up through all of them and each is marked kept or not.
 */

export type OrderPromise = {
  /** When you said it. */
  said: Date;
  from: Date;
  to: Date;
  /** What had just happened: “When it was posted”. */
  when: string;
  /** Why you thought so. */
  why?: string;
  /** Asked for by the person waiting, and not a guess of yours. */
  asked?: boolean;
};
export type OrderTrackingProps = Omit<React.ComponentProps<"section">, "children" | "onChange"> & {
  promises?: OrderPromise[];
  /** What is coming. */
  parcel?: string;
  number?: string;
  /** When it came, and who took it. */
  arrived?: Date;
  arrivedNote?: string;
  /** The time it is. Left out, it is the clock on the wall. */
  now?: Date;
  /** What to do if nobody answers the door. */
  places?: string[];
  onPlaceChange?: (place: string) => void;
  /** Somebody chose another day. Leave it out to take the choice away. */
  onDayChange?: ((day: Date | null) => void) | null;
  /** The driver, or your own number. */
  phone?: string;
  locale?: string;
};

const DAY = 864e5;
const morning = (d: Date, days = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const apart = (a: Date, b: Date) => Math.round((morning(b).getTime() - morning(a).getTime()) / DAY);
/** Nothing is delivered at night, so a day is drawn from six in the morning until eight. */
const [OPENS, SHUTS] = [6, 20];
const SAID = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 3 });
const NUMBERS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const pc = (n: number) => `${SAID.format(n * 100)}%`;

/** Where a parcel is, by way of everything that has been said about it. */
export function OrderTracking({ promises: given, parcel = "A notebook and two pencils", number = "SH 4410 27", arrived, arrivedNote = "Put through the letterbox", now: nowProp, places = PLACES, onPlaceChange, onDayChange, phone = "0117 496 0000", locale = "en-GB", className, ...props }: OrderTrackingProps) {
  const [clock, setClock] = useState(() => nowProp ?? (given ? new Date() : SAMPLE_NOW));
  const now = nowProp ?? clock;
  const [asked, setAsked] = useState<OrderPromise | null>(null);
  const [place, setPlace] = useState(places[0]);
  const box = useRef<HTMLElement>(null);
  const [moved, setMoved] = useState(false);
  const promises = given ?? SAMPLE_PROMISES;
  const count = useRef(promises.length);
  /** Those that were here to begin with. Only what is said after that draws in. */
  const [known] = useState(() => new Set(promises.map((p) => p.said.getTime())));
  useEffect(() => {
    if (nowProp || !given) return;
    const t = setInterval(() => document.visibilityState === "visible" && setClock(new Date()), 30_000);
    return () => clearInterval(t);
  }, [nowProp, given]);
  useEffect(() => {
    if (promises.length !== count.current) setMoved(true);
    count.current = promises.length;
  }, [promises.length]);

  const all = asked ? [...promises, asked] : promises;
  const last = all[all.length - 1];
  if (!last) return null;

  /* the days: every one of them gets the same room, and the one it should come on gets five times as much */
  const first = morning(all.reduce((a, p) => (p.from < a ? p.from : a), arrived ?? last.from));
  const end = all.reduce((a, p) => (p.to > a ? p.to : a), arrived ?? last.to);
  const count1 = apart(first, new Date(end.getTime() - 1)) + 1;
  const big = apart(first, last.from) === apart(first, new Date(last.to.getTime() - 1)) ? apart(first, last.from) : -1;
  const room = count1 === 1 ? 1 : 5;
  const starts = [0];
  for (let i = 0; i < count1; i++) starts.push(starts[i] + (i === big ? room : 1));
  const x = (t: Date) => {
    const d = apart(first, t);
    if (d < 0) return 0;
    if (d >= count1) return 1;
    const part = Math.min(1, Math.max(0, (t.getHours() + t.getMinutes() / 60 - OPENS) / (SHUTS - OPENS)));
    return (starts[d] + part * (starts[d + 1] - starts[d])) / starts[count1];
  };

  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" });
  const dated = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric" });
  const brief = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const hour = new Intl.DateTimeFormat(locale, { hour: "numeric" });
  const one = (p: OrderPromise) => apart(p.from, new Date(p.to.getTime() - 1)) === 0;
  const whole = (p: OrderPromise) => p.to.getTime() - p.from.getTime() >= 10 * 36e5;
  const words = (p: OrderPromise) => (one(p) ? (whole(p) ? `${dated.format(p.from)}, during the day` : `${weekday.format(p.from)}, ${time.format(p.from)} to ${time.format(p.to)}`) : `${dated.format(p.from)} to ${dated.format(new Date(p.to.getTime() - 1))}`);
  const near = (d: Date) => (apart(now, d) === 0 ? "Today" : apart(now, d) === 1 ? "Tomorrow" : dated.format(d));

  const state = (p: OrderPromise) => (arrived ? (arrived >= p.from && arrived <= p.to ? "kept" : "missed") : p.to < now ? "missed" : p === last ? "now" : "still");
  const late = !arrived && last.to < now;
  const broken = all.filter((p) => state(p) === "missed");
  const marks = Array.from({ length: count1 }, (_, i) => i);

  const headline = arrived ? `It came at ${time.format(arrived)}` : late ? "It’s later than we said" : one(last) ? (whole(last) ? `${near(last.from)}, during the day` : `${near(last.from)}, between ${time.format(last.from)} and ${time.format(last.to)}`) : `Between ${dated.format(last.from)} and ${dated.format(new Date(last.to.getTime() - 1))}`;
  const under = arrived
    ? `${arrivedNote}. ${!broken.length ? (all.length === 1 ? "That is when we said." : `That is inside ${all.length === 2 ? "both" : `all ${NUMBERS[all.length] ?? all.length}`} of the times we gave you.`) : broken.length === all.length ? "That is not when we said, at any point. We’re sorry." : `We got ${NUMBERS[broken.length] ?? broken.length} of these wrong, and we’re sorry.`}`
    : late
      ? `We said ${time.format(last.to)} at the latest, and it’s ${time.format(now)}. We don’t have a new time yet. You’ll have one the moment we do.`
      : broken.length
        ? `We told you ${time.format(broken[broken.length - 1].to)} at the latest, and that didn’t happen. ${last.why ?? ""}`
        : last.why;

  const options = [1, 2, 3, 4, 5].map((n) => morning(now, n)).filter((d) => d.getDay() !== 0).slice(0, 4);
  const ask = (d: Date | null) => {
    setMoved(true);
    setAsked(d && { said: now, from: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8), to: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18), when: "When you asked", why: "You’ll have an hour for it that morning.", asked: true });
    onDayChange?.(d);
  };

  return (
    <section ref={box} data-slot="moon-order-tracking" aria-label={`Where it is: ${parcel}`} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-4 pb-4 @[640px]:px-6 @[640px]:pt-5 @[640px]:pb-5">
        <p className="flex flex-wrap items-center gap-x-2 text-[13px]/[20px] text-muted-foreground">
          <span className="font-[540] text-foreground">{parcel}</span>
          <span className="flex items-center gap-0.5 tabular-nums">
            {number}
            <CopyButton value={number} label="Copy the number" className="size-6" />
          </span>
        </p>
        <div role="status">
          <h2 key={headline} className={cn("mt-3 text-[clamp(25px,4.3cqw,42px)] leading-[1.1] font-[580] tracking-[-0.036em] text-balance tabular-nums", moved && "moon-arrive")}>
            {headline}
          </h2>
          {under && <p className={cn("mt-2 max-w-[44em] text-[14px]/[22px] text-pretty", late || (broken.length && !arrived) ? "text-(--moon-warning)" : "text-muted-foreground")}>{under}</p>}
        </div>
        {!arrived && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {places.length > 1 && (
              <label className="flex max-w-full min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="text-muted-foreground">If nobody answers</span>
                <Select items={Object.fromEntries(places.map((p) => [p, p]))} value={place} onValueChange={(v) => (setPlace(String(v)), onPlaceChange?.(String(v)))}>
                  <SelectTrigger aria-label="If nobody answers" className="h-9 w-[236px] max-w-full min-w-0 text-[13px]" />
                  <SelectContent>
                    {places.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
            )}
            {onDayChange !== null &&
              (asked ? (
                <Button variant="secondary" register={false} className="h-auto min-h-9 max-w-full min-w-0 shrink [&>span]:py-1" onClick={() => ask(null)}>
                  <X /> Not another day after all
                </Button>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="secondary" register={false} className="h-auto min-h-9 max-w-full min-w-0 shrink [&>span]:py-1" />}>
                    <CalendarClock /> Another day
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {options.map((d) => (
                      <DropdownMenuItem key={d.getTime()} onClick={() => ask(d)}>
                        {near(d) === "Tomorrow" ? `Tomorrow, ${dated.format(d)}` : dated.format(d)}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ))}
            {phone && (
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={buttonVariants({ variant: "secondary", className: "h-auto min-h-9 max-w-full shrink py-1.5" })}>
                <Phone /> Ring us
              </a>
            )}
          </div>
        )}
      </div>

      <div className="moon-panel mt-[5px] px-4 pt-4 pb-4 @[640px]:px-6 @[640px]:pt-5 @[640px]:pb-6">
        <h3 className="text-[14px]/[20px] font-[570]">What we’ve told you so far</h3>
        <div className="mt-3 @[640px]:grid @[640px]:grid-cols-[262px_minmax(0,1fr)]">
          {/* the days along the top */}
          <div aria-hidden className="relative h-[34px] text-[12px]/[16px] text-(--moon-subtle-foreground) @[640px]:col-start-2">
            {marks.map((i) => (
              <span key={i} className={cn("absolute top-0 overflow-clip ps-1 whitespace-nowrap @[640px]:ps-1.5", i === big && "font-[560] text-foreground")} style={{ insetInlineStart: pc(starts[i] / starts[count1]), width: pc((starts[i + 1] - starts[i]) / starts[count1]) }}>
                {i === big ? dated.format(morning(first, i)) : <>{brief.format(morning(first, i))}<span className="hidden @[640px]:inline"> {morning(first, i).getDate()}</span></>}
              </span>
            ))}
            {big >= 0 &&
              [9, 12, 15, 18].map((h) => {
                const at = morning(first, big);
                at.setHours(h);
                return (
                  <span key={h} className="absolute top-[18px] -translate-x-1/2 text-[11px] tabular-nums rtl:translate-x-1/2" style={{ insetInlineStart: pc(x(at)) }}>
                    {hour.format(at)}
                  </span>
                );
              })}
          </div>
        </div>
        <ol>
          {all.map((p, i) => {
            const is = state(p);
            const [a, b, c, d] = [all[i - 1] ? x(all[i - 1].from) : x(p.from), all[i - 1] ? x(all[i - 1].to) : x(p.to), x(p.from), x(new Date(p.to.getTime() - 1))];
            const newest = i === all.length - 1;
            return (
              <li key={p.said.getTime()} className={cn("relative @[640px]:grid @[640px]:grid-cols-[262px_minmax(0,1fr)]", !known.has(p.said.getTime()) && "moon-track-row")} style={{ "--a": pc(a), "--b": pc(b), "--c": pc(c), "--d": pc(d) } as React.CSSProperties}>
                <div className="relative z-[1] pt-3 pb-1.5 @[640px]:pe-5 @[640px]:pt-5 @[640px]:pb-0">
                  <p className="text-[12.5px]/[17px] text-muted-foreground">
                    {p.when}, <time dateTime={p.said.toISOString()}>{near(p.said) === "Today" ? time.format(p.said) : `${weekday.format(p.said)} ${time.format(p.said)}`}</time>
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[14px]/[20px] font-[560] tracking-[-0.012em] tabular-nums @[640px]:min-h-[28px]">
                    {words(p)}
                    {(is === "kept" || is === "missed") && (
                      <span className={cn("inline-flex items-center gap-1 text-[12.5px] font-[540]", is === "kept" ? "text-(--moon-success)" : "text-(--moon-warning)")}>
                        {is === "kept" ? <Check className="size-3.5" strokeWidth={2.6} aria-hidden /> : <X className="size-3.5" strokeWidth={2.6} aria-hidden />}
                        {is === "kept" ? "Kept" : "Not kept"}
                      </span>
                    )}
                  </p>
                </div>
                {/* phones: the days run behind the words, and the bar stands under them */}
                <div aria-hidden className="absolute inset-0 @[640px]:relative @[640px]:inset-auto">
                  {marks.slice(1).map((m) => (
                    <span key={m} className="moon-track-day" style={{ "--x": pc(starts[m] / starts[count1]) } as React.CSSProperties} />
                  ))}
                  {i > 0 && <span className="moon-track-span moon-track-wash top-0 bottom-[28px]" />}
                </div>
                <div aria-hidden className="relative h-[28px] @[640px]:absolute @[640px]:start-[262px] @[640px]:end-0 @[640px]:bottom-0">
                  <span className="moon-track-bar" data-now={newest ? "" : undefined} data-kept={is === "kept" ? "" : undefined} data-missed={is === "missed" ? "" : undefined} />
                </div>
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[28px] @[640px]:start-[262px] @[640px]:top-0 @[640px]:h-auto">
                  {(arrived ?? now) >= first && <span className="moon-track-line" style={{ "--x": pc(x(arrived ?? now)), "--line": arrived ? "var(--moon-success)" : undefined } as React.CSSProperties} />}
                </div>
              </li>
            );
          })}
        </ol>
        {(arrived ?? now) >= first && (
          <div aria-hidden className="relative h-5 text-[12px]/[16px] font-[560] @[640px]:ms-[262px]">
            <span className={cn("absolute top-1 -translate-x-1/2 whitespace-nowrap rtl:translate-x-1/2", arrived && "text-(--moon-success)")} style={{ insetInlineStart: `clamp(34px, ${pc(x(arrived ?? now))}, calc(100% - 34px))` }}>
              {arrived ? `Here, ${time.format(arrived)}` : `Now, ${time.format(now)}`}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

const PLACES = ["Leave it with a neighbour", "Leave it behind the gate", "Take it back, and try again"];
/* ---- a sample parcel: ordered on a Tuesday, and here by Friday ---- */
const jan = (d: number, h = 0, m = 0) => new Date(2027, 0, d, h, m);
export const SAMPLE_NOW = jan(15, 9, 12);
export const SAMPLE_PROMISES: OrderPromise[] = [
  { said: jan(12, 14, 2), from: jan(14), to: jan(19), when: "When you paid", why: "That is what we say to everybody." },
  { said: jan(13, 17, 40), from: jan(14, 8), to: jan(16, 18), when: "When we posted it", why: "It caught the evening van." },
  { said: jan(14, 21, 15), from: jan(15, 8), to: jan(15, 18), when: "When it reached Bristol", why: "It’s at the depot by the river." },
  { said: jan(15, 8, 50), from: jan(15, 11, 10), to: jan(15, 12, 10), when: "When the van set out", why: "There are eleven doors before yours." },
];
