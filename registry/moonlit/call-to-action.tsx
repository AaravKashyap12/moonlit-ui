"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { ArrowRight, CalendarPlus, Check, Mail } from "lucide-react";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AvatarGroup } from "./avatar";
import { Button, buttonVariants } from "./button";
import { Tabs, TabsList, TabsTab } from "./tabs";
import "./moonlit.css";
import "./block.css";
import "./call-to-action.css";

/*
 * A call to action that has looked at the clock.
 *
 * “Get started in minutes” is on every page there is. This one says which minutes. It reads the time where the
 * reader is and works it out: start now and it’s sent by 14:31, with what happens at each minute on the way. And
 * since most people who mean to do something don’t do it at once, “tomorrow” is a real answer here. It moves the
 * whole plan to the morning and puts it in their calendar.
 */

export type CallToActionStep = {
  /** Minutes after starting. The first is usually 0. */
  after: number;
  label: string;
  text?: string;
  /** A small picture of it: a few lines of your product. */
  picture?: React.ReactNode;
};
export type CallToActionProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** What will have happened by the end: “it’s sent”, “you’re live”. */
  done?: string;
  sub?: React.ReactNode;
  steps?: CallToActionStep[];
  action?: { label: string; href: string };
  /** The hour of tomorrow that “Tomorrow” means. */
  tomorrowAt?: number;
  /** What the calendar entry is called, and where it points. */
  reminder?: { title: string; url?: string };
  /** Fix the time, for a picture or a test. */
  now?: Date;
  locale?: string;
};

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");

/** What the reader could have by a certain minute today, and a way to put it off until tomorrow. */
export function CallToAction({
  done = "it’s sent",
  sub = "No call to book and nobody to ask. This is what the next few minutes look like.",
  steps = STEPS,
  action = { label: "Start now", href: "#" },
  tomorrowAt = 9,
  reminder = { title: "Set up Fieldnotes" },
  now: fixed,
  locale = "en-GB",
  className,
  ...props
}: CallToActionProps) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.35 });
  const reduced = useReducedMotion();
  const [now, setNow] = useState<Date | null>(null);
  const [when, setWhen] = useState("now");
  const [saved, setSaved] = useState(false);

  // the clock is the reader’s, so it is only known once the page is in front of them. It is told once a minute
  useEffect(() => {
    if (fixed) return setNow(fixed);
    let t = 0;
    const tell = () => {
      setNow(new Date());
      t = window.setTimeout(tell, 60_050 - (Date.now() % 60_000));
    };
    tell();
    return () => clearTimeout(t);
  }, [fixed]);

  const total = Math.max(1, ...steps.map((s) => s.after));
  const later = when === "later";
  const from = now && (later ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, tomorrowAt) : now);
  const at = (after: number) => (from ? new Date(from.getTime() + after * 60000) : null);
  const end = at(total);
  const day = end && new Intl.DateTimeFormat(locale, { weekday: "long" }).format(end);
  /** The minutes between a step and the one after it. */
  const gap = (i: number) => (steps[i + 1]?.after ?? total + total * 0.3) - steps[i].after;
  const wait = seen || reduced ? undefined : "";

  /** A plain calendar file: every calendar reads one, and nobody has to sign in to anything. */
  const save = () => {
    if (!from || !end) return;
    const file = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Moonlit UI//Call to action//EN", "BEGIN:VEVENT", `UID:${stamp(from)}-${reminder.title.replace(/\W+/g, "-").toLowerCase()}`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(from)}`, `DTEND:${stamp(end)}`, `SUMMARY:${reminder.title.replace(/([,;\\])/g, "\\$1")}`, ...(reminder.url ? [`URL:${reminder.url}`] : []), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const url = URL.createObjectURL(new Blob([file], { type: "text/calendar" }));
    Object.assign(document.createElement("a"), { href: url, download: `${reminder.title.replace(/\W+/g, "-").toLowerCase()}.ics` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaved(true);
  };

  return (
    <section data-slot="moon-call-to-action" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <div ref={box} className="moon-panel px-5 pt-8 pb-6 @[720px]:px-10 @[720px]:pt-12 @[720px]:pb-9">
        <div className="flex items-start justify-between gap-8">
          <div className="min-w-0">
        <h2 className="min-h-[2.1em] text-[clamp(34px,7.4cqw,68px)] leading-[1.05] font-[580] tracking-[-0.046em]">
          {end ? (
            <>
              <span className="sr-only">
                {later ? "Start tomorrow" : "Start now"}, and {done} by <Told d={end} />
                {later ? ` on ${day}` : ""}.
              </span>
              <span aria-hidden className="block min-h-[1.05em]">
                {later ? "Start tomorrow" : "Start now"},
              </span>
              <span aria-hidden className="block min-h-[1.05em]">
                and {done} by <Clock d={end} animated={!reduced} />.
              </span>
            </>
          ) : (
            <>
              Start now, <br />
              and {done} in {total} minutes.
            </>
          )}
        </h2>
        {sub && <p className="mt-4 max-w-[40em] text-[16px]/[25px] tracking-[-0.011em] text-pretty text-muted-foreground">{sub}</p>}

        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
          {later ? (
            <Button size="lg" className="text-[15px]" onClick={save}>
              {saved ? <Check /> : <CalendarPlus />}
              {saved ? "Saved. Open it to add it" : "Put it in my calendar"}
            </Button>
          ) : (
            <a href={action.href} className={buttonVariants({ size: "lg", className: "h-auto min-h-11 max-w-full shrink py-2 text-[15px]" })}>
              {action.label}
              <ArrowRight className="rtl:-scale-x-100" />
            </a>
          )}
          <Tabs className="gap-0" value={when} onValueChange={(v) => (setWhen(String(v)), setSaved(false))}>
            <TabsList aria-label="When">
              <TabsTab value="now">Now</TabsTab>
              <TabsTab value="later">Tomorrow at {tomorrowAt}</TabsTab>
            </TabsList>
          </Tabs>
        </div>

          </div>
          <div className="hidden @[900px]:block">
            <Face from={from} minutes={total} later={later} />
          </div>
        </div>

        {/* wide: the minutes run along. Narrow: they run down */}
        <ol className="relative mt-10 grid grid-cols-[minmax(0,1fr)] gap-y-6 ps-7 @[720px]:hidden">
          <span aria-hidden className="absolute start-[5px] top-2 bottom-10 w-px bg-(--moon-border-strong)" />
          {steps.map((s, i) => (
            <li key={s.label} className="moon-cta-step relative" data-wait={wait} style={{ "--at": s.after / total } as React.CSSProperties}>
              <span aria-hidden className="moon-cta-dot absolute -start-7 top-[4px]" />
              <Step step={s} time={at(s.after)} animated={!reduced} last={i === steps.length - 1} />
            </li>
          ))}
        </ol>
        <ol className="mt-14 hidden @[720px]:grid" style={{ gridTemplateColumns: steps.map((_, i) => `minmax(0, ${Math.max(gap(i), total * 0.27)}fr)`).join(" ") }}>
          {steps.map((s, i) => (
            <li key={s.label} className="moon-cta-step relative min-w-0 pe-6 pt-7 last:pe-0" data-wait={wait} style={{ "--at": s.after / total } as React.CSSProperties}>
              {/* a tick to a minute, between this step and the next */}
              <span aria-hidden className="absolute inset-x-0 top-0">
                <span className="moon-cta-ticks" style={{ "--minutes": Math.max(1, gap(i)) } as React.CSSProperties} />
                {i < steps.length - 1 && <span className="moon-cta-way" data-wait={wait} style={{ animationDelay: `${(s.after / total) * 1000}ms`, animationDuration: `${(gap(i) / total) * 1000 + 300}ms` }} />}
                <span className="moon-cta-dot absolute start-0 -top-[5px]" />
              </span>
              <Step step={s} time={at(s.after)} animated={!reduced} last={i === steps.length - 1} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** The reader’s clock, with the minutes it would take marked on its face. */
function Face({ from, minutes, later }: { from: Date | null; minutes: number; later: boolean }) {
  const turned = useRef({ hour: 0, minute: 0, set: false });
  if (from) {
    const [hour, minute] = [(from.getHours() % 12) * 30 + from.getMinutes() * 0.5, from.getMinutes() * 6];
    const t = turned.current;
    // the hands go on to tomorrow, and come back from it: they never take the short way through yesterday
    const go = (was: number, to: number, on: boolean) => was + (on ? (((to - was) % 360) + 360) % 360 : -((((was - to) % 360) + 360) % 360));
    if (!t.set) turned.current = { hour, minute, set: true };
    else if (Math.abs(((t.minute % 360) + 360) % 360 - minute) > 0.01 || Math.abs(((t.hour % 360) + 360) % 360 - hour) > 0.01) turned.current = { hour: go(t.hour, hour, later || minute > 0), minute: go(t.minute, minute, later), set: true };
  }
  const { hour, minute } = turned.current;
  const end = (Math.min(59.9, minutes) * 6 * Math.PI) / 180;
  const r = 74;
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden className="moon-cta-face size-[210px] shrink-0" data-set={from ? "" : undefined}>
      <circle r="98" fill="var(--card)" stroke="var(--moon-border-strong)" />
      {Array.from({ length: 60 }, (_, i) => (
        <path key={i} d={i % 5 ? "M0 -92V-88" : "M0 -92V-83"} transform={`rotate(${i * 6})`} stroke="currentColor" strokeWidth={i % 5 ? 1 : 2} strokeOpacity={i % 5 ? 0.35 : 0.9} />
      ))}
      <g className="moon-cta-hand" style={{ rotate: `${minute}deg` }}>
        <path d={`M0 0V${-r}A${r} ${r} 0 ${end > Math.PI ? 1 : 0} 1 ${(Math.sin(end) * r).toFixed(2)} ${(-Math.cos(end) * r).toFixed(2)}Z`} fill="var(--moon-brand)" fillOpacity="0.16" />
        <path d={`M0 ${-r}A${r} ${r} 0 ${end > Math.PI ? 1 : 0} 1 ${(Math.sin(end) * r).toFixed(2)} ${(-Math.cos(end) * r).toFixed(2)}`} fill="none" stroke="var(--moon-brand)" strokeWidth="3.5" />
      </g>
      <path className="moon-cta-hand" style={{ rotate: `${hour}deg` }} d="M0 13V-46" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path className="moon-cta-hand" style={{ rotate: `${minute}deg` }} d="M0 16V-74" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle r="4.6" fill="currentColor" />
      <circle r="1.6" fill="var(--card)" />
    </svg>
  );
}

function Step({ step, time, animated, last }: { step: CallToActionStep; time: Date | null; animated: boolean; last: boolean }) {
  return (
    <>
      <p className={cn("h-[18px] text-[13px]/[18px] font-[560] tabular-nums", last ? "text-(--moon-brand-text)" : "text-muted-foreground")}>
        {time ? (
          <>
            <span className="sr-only">
              <Told d={time} />
            </span>
            <span aria-hidden>
              <Clock d={time} animated={animated} />
            </span>
          </>
        ) : (
          `After ${step.after} min`
        )}
      </p>
      <h3 className="mt-0.5 text-[16px]/[22px] font-[570] tracking-[-0.016em]">{step.label}</h3>
      {step.text && <p className="mt-0.5 text-[13.5px]/[19px] text-pretty text-muted-foreground">{step.text}</p>}
      {step.picture && (
        <div aria-hidden inert className="mt-3.5 max-w-[260px]">
          {step.picture}
        </div>
      )}
    </>
  );
}

const Told = ({ d }: { d: Date }) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const TURN = { duration: 620, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };
const Clock = ({ d, animated }: { d: Date; animated: boolean }) => (
  <span className="inline-flex h-[1em] items-center align-baseline leading-none tabular-nums [--number-flow-mask-height:0.1em]">
    <NumberFlowGroup>
      <NumberFlow value={d.getHours()} format={{ minimumIntegerDigits: 2 }} animated={animated} transformTiming={TURN} spinTiming={TURN} />
      <NumberFlow value={d.getMinutes()} prefix=":" format={{ minimumIntegerDigits: 2 }} animated={animated} transformTiming={TURN} spinTiming={TURN} />
    </NumberFlowGroup>
  </span>
);

/* ---- the sample: a team’s first release notes, in eleven minutes ---- */
const slip = "rounded-[10px] bg-card px-3 py-2.5 text-[12px]/[17px] shadow-[0_0_0_1px_var(--border),0_1px_2px_var(--moon-panel-shade)]";
const STEPS: CallToActionStep[] = [
  {
    after: 0,
    label: "You’re in",
    text: "An address and a code. No card.",
    picture: (
      <div className={cn(slip, "flex items-center gap-2")}>
        <span className="grid size-6 place-items-center rounded-[7px] bg-foreground text-[11px] font-[650] text-background">F</span>
        <span className="min-w-0 truncate font-[560]">All yours</span>
        <Check className="ms-auto size-3.5 text-(--moon-success)" strokeWidth={2.4} />
      </div>
    ),
  },
  {
    after: 2,
    label: "Your changes are here",
    text: "Brought over from where you keep them.",
    picture: (
      <ul className={cn(slip, "space-y-1.5")}>
        {["Faster search", "Quiet hours", "Long tables"].map((t, i) => (
          <li key={t} className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-(--moon-brand)" />
            {t}
            <span className="ms-auto text-(--moon-subtle-foreground) tabular-nums">{[412, 418, 421][i]}</span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    after: 6,
    label: "The notes are written",
    text: "You change what you’d say differently.",
    picture: (
      <div className={slip}>
        <p className="font-[570]">What’s new this week</p>
        <p className="mt-0.5 text-muted-foreground">Results now arrive as you type, in every workspace.</p>
      </div>
    ),
  },
  {
    after: 11,
    label: "They’re sent",
    text: "To everybody who asked to hear.",
    picture: (
      <div className={cn(slip, "flex items-center gap-2.5")}>
        <Mail className="size-3.5 text-muted-foreground" />
        <AvatarGroup size="xs" max={3} people={[{ name: "Mei Tanaka", tint: "#0f8a8a" }, { name: "Theo Lark", tint: "#12925a" }, { name: "Priya Nair", tint: "#7a5af5" }]} />
        <span className="min-w-0 truncate text-muted-foreground tabular-nums">2,310 people</span>
      </div>
    ),
  },
];
