"use client";

import { Slider } from "@base-ui/react/slider";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./button";
import { Street } from "./street";
import { ThemeToggle } from "./theme-toggle";
import "./moonlit.css";
import "./block.css";
import "./footer.css";

/*
 * A footer with the team’s own street.
 *
 * People reach the foot of a page when they are about to write to you, and what they want to know is whether anyone
 * is there. So it says what time it is where you work and whether you are up, and along the bottom is your street at
 * that hour: windows lit at breakfast and dark by midnight, and one house where the lights are on while somebody is
 * at work. Take hold of the day and run it along, and the sun and the moon come with you, to find an hour that suits
 * you both. It reads the time in both places.
 */

export type FooterColumn = { title: string; links: { label: string; href: string }[] };
export type FooterPlace = {
  city: string;
  /** An IANA time zone, such as Europe/Lisbon. */
  timeZone: string;
  /** Working hours, on a 24 hour clock. */
  opens?: number;
  closes?: number;
  /** Working days: 0 is Sunday. */
  days?: number[];
};
export type FooterProps = React.ComponentProps<"footer"> & {
  name?: string;
  mark?: React.ReactNode;
  place?: FooterPlace;
  /** The button beside the hour. */
  contact?: { label: string; href: string };
  columns?: FooterColumn[];
  legal?: { label: string; href: string }[];
  /** Leave out the light and dark switch if your page has no dark. */
  themes?: boolean;
  /** Fix the time, for a picture or a test. */
  now?: Date;
  locale?: string;
};

type There = { hour: number; day: number };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const clock = (h: number) => {
  const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** The hour and the day of the week in a place. */
function there(at: Date, timeZone?: string): There {
  const part = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at).map((p) => [p.type, p.value]));
  return { hour: Number(part.hour) + Number(part.minute) / 60, day: DAYS.indexOf(part.weekday) };
}

/** What the team would say, at an hour on a day. */
function mood({ hour, day }: There, { opens = 9, closes = 18, days = [1, 2, 3, 4, 5] }: FooterPlace) {
  const on = days.includes(day);
  if (hour < 6.5 || hour >= 22.5) return "We’re asleep.";
  if (!on) return `It’s ${DAYS[day]}, and we’re out.`;
  if (hour < opens) return "We’re having breakfast.";
  if (hour < closes) return "We’re at work.";
  return "We’ve gone home.";
}
/** When someone will next be there: “at 09:00”, “on Monday at 09:00”. */
function next({ hour, day }: There, { opens = 9, days = [1, 2, 3, 4, 5] }: FooterPlace) {
  for (let i = 0; i < 8; i++) {
    const d = (day + i) % 7;
    if (!days.includes(d) || (!i && hour >= opens)) continue;
    return i === 0 ? `at ${clock(opens)}` : i === 1 ? `tomorrow at ${clock(opens)}` : `on ${DAYS[d]} at ${clock(opens)}`;
  }
  return `at ${clock(opens)}`;
}

/** The foot of a site: whether anyone is there, the links, and the street outside. */
export function Footer({
  name = "Fieldnotes",
  mark,
  place = LISBON,
  contact = { label: "Write to us", href: "#" },
  columns = COLUMNS,
  legal = [
    { label: "Privacy", href: "#" },
    { label: "Terms", href: "#" },
  ],
  themes = true,
  now: fixed,
  className,
  ...props
}: FooterProps) {
  // nothing about the time is known until the page is in someone's hands, wherever they are
  const [now, setNow] = useState<Date | null>(null);
  /** The hour the day has been moved to, where the team is. */
  const [moved, setMoved] = useState<number | null>(null);
  useEffect(() => {
    if (fixed) return setNow(fixed);
    let t = 0;
    const tell = () => {
      setNow(new Date());
      t = window.setTimeout(tell, 60_050 - (Date.now() % 60_000));
    };
    tell();
    return () => window.clearTimeout(t);
  }, [fixed]);

  const { here, away } = useMemo(() => {
    if (!now) return { here: null, away: 0 };
    const here = there(now, place.timeZone);
    const yours = there(now);
    // how far ahead of the team the reader is, from -12 to 12 hours
    let away = yours.hour - here.hour;
    if (away > 12) away -= 24;
    if (away <= -12) away += 24;
    return { here, away };
  }, [now, place.timeZone]);

  const hour = moved ?? here?.hour ?? 0;
  const at = here && { hour, day: here.day };
  const { opens = 9, closes = 18, days = [1, 2, 3, 4, 5] } = place;
  const open = !!at && days.includes(at.day) && at.hour >= opens && at.hour < closes;

  return (
    <footer data-slot="moon-footer" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-[14px]/[22px] tracking-[-0.008em] text-foreground", className)} {...props}>
      <div className="flex flex-col items-start gap-x-10 gap-y-6 @[720px]:flex-row @[720px]:items-end @[720px]:justify-between">
        <p className="min-h-[3.4em] text-[clamp(25px,4.4cqw,38px)] leading-[1.14] font-[570] tracking-[-0.038em] tabular-nums" aria-live="off">
          {at ? (
            <>
              {moved === null ? `It’s ${clock(hour)} in ${place.city}.` : `At ${clock(hour)} in ${place.city}`} <br />
              <span className="text-muted-foreground">
                {moved === null ? mood(at, place) : `it’s ${clock(hour + away)} where you are.`}
                <br />
                {moved !== null ? (open ? "We’d be at our desks." : "We’d be away.") : open ? "Write, and we’ll answer today." : `We’ll answer ${next(at, place)}.`}
              </span>
            </>
          ) : (
            <>
              {name} <br />
              <span className="text-muted-foreground">is made in {place.city}.</span>
            </>
          )}
        </p>
        <div className="flex gap-2">
          <a href={contact.href} className={buttonVariants({ size: "lg", className: "h-auto min-h-11 max-w-full shrink py-2 text-[15px]" })}>
            {contact.label}
          </a>
          {moved !== null && (
            <Button variant="secondary" size="lg" register={false} className="moon-arrive text-[15px]" onClick={() => setMoved(null)}>
              Back to now
            </Button>
          )}
        </div>
      </div>

      <nav aria-label="Footer" className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 @[620px]:grid-cols-4">
        <p className="col-span-2 flex h-6 items-center gap-2 font-[600] @[620px]:col-span-1">
          {mark ?? (
            <span aria-hidden className="grid size-6 place-items-center rounded-[7px] bg-foreground text-[12px] font-[650] text-background">
              {name[0]}
            </span>
          )}
          {name}
        </p>
        {columns.map((c) => (
          <div key={c.title}>
            <h2 className="text-[13.5px]/[24px] font-[570]">{c.title}</h2>
            <ul className="mt-1.5">
              {c.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="inline-flex min-h-[30px] items-center rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-11">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="moon-tray mt-12">
        <div className="relative h-[230px] overflow-clip rounded-[13px] @[720px]:h-[290px]">
          <Street hour={at ? hour : 2} open={open} duration={moved === null ? 1400 : 260} className="absolute inset-0" />
          {at && (
            <Slider.Root value={hour} min={0} max={24} step={0.25} largeStep={3} onValueChange={(v) => setMoved(v as number)} className="absolute inset-0 [direction:ltr]">
              <Slider.Control className="size-full touch-pan-y">
                <Slider.Track className="relative size-full">
                  <Slider.Thumb className="moon-footer-hand" aria-label={`The hour in ${place.city}`} getAriaValueText={(_, v) => `${clock(v)} in ${place.city}, ${clock(v + away)} where you are`} style={{ "--at": (hour / 24).toFixed(3) } as React.CSSProperties}>
                    <span aria-hidden>
                      {place.city} {clock(hour)}
                      {Math.abs(away) > 0.01 && <span className="ms-2 opacity-70">You {clock(hour + away)}</span>}
                    </span>
                  </Slider.Thumb>
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
          )}
        </div>
        <div className="flex min-h-11 flex-wrap items-center gap-x-5 gap-y-1 px-3 pt-1.5 pb-1 text-[12.5px] text-muted-foreground">
          <span>
            © {now?.getFullYear() ?? ""} {name}
          </span>
          {legal.map((l) => (
            <a key={l.label} href={l.href} className="rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              {l.label}
            </a>
          ))}
          {themes && <ThemeToggle variant="sky" className="ms-auto" />}
        </div>
      </div>
    </footer>
  );
}

const LISBON: FooterPlace = { city: "Lisbon", timeZone: "Europe/Lisbon", opens: 9, closes: 18, days: [1, 2, 3, 4, 5] };
const COLUMNS: FooterColumn[] = [
  { title: "Product", links: ["Releases", "Search", "Quiet hours", "Prices"].map((label) => ({ label, href: "#" })) },
  { title: "Learn", links: ["Guides", "Changelog", "Help", "Status"].map((label) => ({ label, href: "#" })) },
  { title: "Company", links: ["About us", "Jobs", "Press"].map((label) => ({ label, href: "#" })) },
];
