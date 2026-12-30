"use client";

import { Slider } from "@base-ui/react/slider";
import { Check, Mail, MessageSquare, Phone } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./button";
import { Field, FieldError, FieldLabel } from "./field";
import { Input, Textarea } from "./input";
import { RadioCard, RadioGroup } from "./radio-group";
import "./moonlit.css";
import "./block.css";
import "./contact.css";

/*
 * A contact page that says when.
 *
 * “We aim to respond within two business days” is what is written by somebody who will not be answering. Here are the
 * people who will, and the hours they are at their desks, in your own time. A line goes from when you write to when
 * you would hear, worked out from how long it really took last month. Slide it, and see what waiting until the
 * morning would cost you. The button says the hour.
 */

export type ContactPerson = {
  id: string;
  name: string;
  /** When they are there on a day of the week, 0 for Sunday, in the reader’s own time: [[9, 12.5], [13.5, 17]]. */
  there: (weekday: number) => [from: number, to: number][];
};
export type ContactWay = {
  id: string;
  label: string;
  /** How long it usually takes once somebody is there, in minutes, and how long nine in ten had to wait. */
  usual: number;
  most: number;
  icon?: React.ReactNode;
  /** A number to ring. Without one, there is a form. */
  tel?: string;
};
export type ContactProps = Omit<React.ComponentProps<"section">, "children"> & {
  people?: ContactPerson[];
  ways?: ContactWay[];
  now?: Date;
  title?: string;
  onSend?: (message: { email: string; text: string; way: string }) => unknown;
  locale?: string;
};

const HOUR = 36e5;
/** Two days, near enough, from six this morning. */
const SPAN = 42;

/** Who will answer, and when you would hear from them. */
export function Contact({ people = PEOPLE, ways = WAYS, now = new Date(2027, 0, 5, 16, 40), title = "When would you hear from us?", onSend, locale = "en-GB", className, ...props }: ContactProps) {
  const id = useId();
  const box = useRef<HTMLFormElement>(null);
  const [way, setWay] = useState(ways[0].id);
  const [at, setAt] = useState(now.getTime());
  const [held, setHeld] = useState(false);
  const [email, setEmail] = useState("");
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState<{ email?: string; text?: string }>({});
  const [state, setState] = useState<"open" | "busy" | "done">("open");
  const [failed, setFailed] = useState<string | null>(null);

  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 6).getTime();
  const x = (t: number) => (t - start) / (SPAN * HOUR);
  const by = ways.find((w) => w.id === way) ?? ways[0];
  const midnight = (t: number, days = 0) => {
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
  };
  /** Every time somebody is there, over the days that matter. */
  const shifts = people.flatMap((p) =>
    Array.from({ length: 9 }, (_, i) => midnight(start, i)).flatMap((day) => p.there(new Date(day).getDay()).map(([a, b]) => ({ id: p.id, from: day + a * HOUR, to: day + b * HOUR }))),
  );
  /* an answer takes so many minutes of somebody being there. The nights don’t count */
  const hear = (from: number, minutes: number) => {
    let left = minutes * 6e4;
    let t = from;
    for (let guard = 0; guard < 60; guard++) {
      const open = shifts.filter((s) => s.to > t).sort((a, b) => a.from - b.from)[0];
      if (!open) return t;
      t = Math.max(t, open.from);
      // as long as anybody is there, it is being looked at
      const until = shifts.filter((s) => s.from <= t && s.to > t).reduce((m, s) => Math.max(m, s.to), 0);
      if (until - t >= left) return t + left;
      left -= until - t;
      t = until;
    }
    return t;
  };
  const usual = hear(at, by.usual);
  const most = hear(at, by.most);
  const here = (id: string, t: number) => shifts.some((s) => s.id === id && s.from <= t && s.to > t);
  const anybody = people.some((p) => here(p.id, at));
  const moved = Math.abs(at - now.getTime()) > 6e4;

  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" });
  /* to the nearest five minutes, as nobody could promise better */
  const round = (t: number) => Math.round(t / 3e5) * 3e5;
  const when = (t: number, long = true) => {
    const r = round(t);
    const days = Math.round((midnight(r) - midnight(now.getTime())) / 864e5);
    return `${days === 0 ? "" : days === 1 ? (long ? "tomorrow at " : "tomorrow, ") : `${weekday.format(r)}${long ? " at " : ", "}`}${time.format(r)}`;
  };
  const names = new Intl.ListFormat(locale, { type: "conjunction" });
  const who = people.filter((p) => here(p.id, Math.min(usual, shifts.reduce((m, s) => Math.max(m, s.to), 0)) - 1)).map((p) => p.name);
  const headline = by.tel ? (anybody ? `Somebody picks up in ${by.usual} ${by.usual === 1 ? "minute" : "minutes"}` : `Nobody is there until ${when(hear(at, 0))}`) : `${when(usual).replace(/^./, (c) => c.toUpperCase())}`;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state !== "open") return;
    const w = { email: /^\S+@\S+\.\S{2,}$/.test(email.trim()) ? undefined : "Write it in full, like name@example.com.", text: text.trim() ? undefined : "What would you like to ask?" };
    setWrong(w);
    const first = w.email ? "email" : w.text ? "text" : null;
    if (first) return box.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    setState("busy");
    setFailed(null);
    try {
      await (onSend ? onSend({ email: email.trim(), text: text.trim(), way }) : new Promise((r) => setTimeout(r, 700)));
      setAt(now.getTime());
      setState("done");
    } catch (err) {
      setFailed(err instanceof Error && err.message ? err.message : "That didn’t go. What you wrote is still here. Try again.");
      setState("open");
    }
  };

  return (
    <section data-slot="moon-contact" aria-label={title} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5">
        <div role="status">
          <p className="text-[14px]/[20px] text-muted-foreground">{title}</p>
          <p className="mt-0.5 text-[clamp(27px,4.8cqw,40px)] leading-[1.12] font-[590] tracking-[-0.042em] text-balance tabular-nums">{headline}</p>
          <p className="mt-1.5 min-h-[42px] text-[14px]/[21px] text-pretty text-muted-foreground @[640px]:min-h-[21px]">
            {by.tel ? `At the longest it was ${by.most} minutes, last month.` : `From ${names.format(who.length ? who : [people[0].name])}, if you ${moved ? `${by.label.toLowerCase()} at ${when(at)}` : `${by.label.toLowerCase()} now`}. Going by last month, nine in ten would hear by ${when(most)}.`}
          </p>
        </div>

        {ways.length > 1 && (
          <RadioGroup aria-label="How" value={way} onValueChange={(v) => setWay(v as string)} disabled={state !== "open"} className="mt-4 grid-cols-[minmax(0,1fr)] gap-2 @[520px]:auto-cols-fr @[520px]:grid-flow-col @[520px]:grid-cols-none">
            {ways.map((w) => (
              <RadioCard key={w.id} value={w.id} className="h-full min-h-11 items-center gap-2.5 px-3 py-2.5">
                <span className="flex items-center gap-2 text-[13.5px]/[20px] font-[560] [&_svg]:size-4 [&_svg]:text-muted-foreground">
                  {w.icon}
                  {w.label}
                </span>
              </RadioCard>
            ))}
          </RadioGroup>
        )}

        <div className="moon-desks mt-4" data-held={held ? "" : undefined}>
          {[0, 1].map((d) => {
            const [a, b] = [midnight(start, d) + 20 * HOUR, midnight(start, d + 1) + 7 * HOUR];
            return <span key={d} aria-hidden className="moon-desks-night" style={{ left: `calc(var(--told) + (100% - var(--told)) * ${Math.min(1, x(a))})`, right: `calc((100% - var(--told)) * ${Math.max(0, 1 - x(b))})` }} />;
          })}
          <ul>
            {people.map((p) => (
              <li key={p.id} className="moon-desks-row flex items-center">
                <span className={cn("relative z-[1] w-(--told) truncate pe-3 font-[540] transition-colors duration-300", !here(p.id, at) && "text-muted-foreground")}>{p.name}</span>
                <span className="sr-only">{here(p.id, at) ? " is there then" : " isn’t there then"}</span>
                <span aria-hidden className="moon-desks-line">
                  {shifts
                    .filter((s) => s.id === p.id && x(s.from) < 1 && x(s.to) > 0)
                    .map((s) => (
                      <span key={s.from} className="moon-desks-here" data-on={at >= s.from && at < s.to ? "" : undefined} style={{ "--a": Math.max(0, x(s.from)).toFixed(5), "--b": Math.min(1, x(s.to)).toFixed(5) } as React.CSSProperties} />
                    ))}
                </span>
              </li>
            ))}
          </ul>
          <div className="moon-desks-plot">
            <span aria-hidden className="moon-desks-wait" data-beyond={x(usual) > 1 ? "" : undefined} style={{ "--a": x(at).toFixed(5), "--b": Math.min(0.995, x(usual)).toFixed(5) } as React.CSSProperties} />
            {x(usual) <= 1 && <span aria-hidden className="moon-desks-hear" style={{ "--b": x(usual).toFixed(5) } as React.CSSProperties} />}
            <Slider.Root
              value={(at - start) / HOUR}
              min={0}
              max={SPAN}
              step={0.25}
              largeStep={3}
              disabled={state !== "open"}
              onValueChange={(v) => {
                setHeld(true);
                // you can’t write yesterday
                setAt(Math.max(now.getTime(), start + (v as number) * HOUR));
              }}
              onValueCommitted={() => setHeld(false)}
              className="absolute inset-0"
            >
              <Slider.Control className="size-full touch-pan-y cursor-ew-resize">
                <Slider.Track className="relative size-full">
                  <Slider.Thumb className="moon-desks-hand" aria-label="When you write" getAriaValueText={() => `${when(at)}. You’d hear ${when(usual)}`}>
                    <span aria-hidden style={{ "--nudge": `${Math.max(0, x(at) - 0.92) * -420}px` } as React.CSSProperties}>
                      {moved ? when(at, false).replace(/^./, (c) => c.toUpperCase()) : "Now"}
                    </span>
                  </Slider.Thumb>
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
          </div>
          <div aria-hidden className="moon-desks-axis">
            {[9, 15, 21, 27, 33, 39, 45].map((h) => {
              const t = midnight(start) + h * HOUR;
              return (
                x(t) < 0.98 && (
                  <span key={h} className={cn((h === 21 || h === 33 || h === 15 || h === 45) && "@max-[560px]:hidden")} style={{ left: `${x(t) * 100}%`, opacity: Math.abs(x(t) - x(at)) < 0.13 ? 0 : 1 }}>
                    {time.format(t)}
                  </span>
                )
              );
            })}
          </div>
        </div>
      </div>

      <div className="moon-panel mt-[5px] px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5 @[560px]:pb-5">
        {by.tel ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <p className="min-w-0 flex-1 basis-[200px] text-[22px]/[30px] font-[580] tracking-[-0.026em] tabular-nums">{by.tel}</p>
            <a href={`tel:${by.tel.replace(/[^\d+]/g, "")}`} className={buttonVariants({ className: "h-auto min-h-10 max-w-full shrink py-2" })}>
              <Phone /> Ring us
            </a>
          </div>
        ) : state === "done" ? (
          <div className="moon-arrive" role="status">
            <p className="flex items-center gap-2 text-[16px]/[24px] font-[570] text-(--moon-success)">
              <Check className="size-5" strokeWidth={2.4} aria-hidden /> We have it
            </p>
            <p className="mt-1 text-[14px]/[22px] text-pretty text-muted-foreground">
              You’ll hear {when(usual).includes("at") ? when(usual) : `by about ${when(usual)}`}, at {email.trim()}. If it’s later than {when(most)}, something has gone wrong, and it’s with us.
            </p>
          </div>
        ) : (
          <form ref={box} noValidate onSubmit={send} className="grid grid-cols-[minmax(0,1fr)] gap-3.5">
            <Field invalid={!!wrong.email} className="max-w-[360px]">
              <FieldLabel>Your email</FieldLabel>
              <Input name="email" type="email" autoComplete="email" spellCheck={false} value={email} onChange={(e) => (setEmail(e.target.value), setWrong((w) => ({ ...w, email: undefined })))} className="h-10" />
              <FieldError match={!!wrong.email}>{wrong.email}</FieldError>
            </Field>
            <Field invalid={!!wrong.text}>
              <FieldLabel htmlFor={`${id}-text`}>What is it about?</FieldLabel>
              <Textarea id={`${id}-text`} aria-invalid={!!wrong.text || undefined} name="text" rows={4} value={text} onChange={(e) => (setText(e.target.value), setWrong((w) => ({ ...w, text: undefined })))} className="min-h-[104px]" />
              <FieldError match={!!wrong.text}>{wrong.text}</FieldError>
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              {failed ? (
                <p role="alert" className="min-w-0 flex-1 basis-[200px] text-(--moon-destructive-text)">
                  {failed}
                </p>
              ) : (
                <p className="min-w-0 flex-1 basis-[200px] text-muted-foreground">A person reads it, and the same person answers.</p>
              )}
              <Button type="submit" loading={state === "busy"} className="h-auto min-h-10 w-full max-w-full shrink @[480px]:w-auto [&>span]:py-1">
                Send it, and hear by {when(hear(now.getTime(), by.usual), false)}
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

/* ---- a sample of three people who answer, and none of them real ---- */
const week = (list: [number, number][], days = [1, 2, 3, 4, 5]) => (d: number) => (days.includes(d) ? list : []);
const PEOPLE: ContactPerson[] = [
  { id: "1", name: "Ines", there: week([[8, 12.5], [13.5, 16.5]]) },
  { id: "2", name: "Tomas", there: week([[10, 13], [14, 18.5]]) },
  { id: "3", name: "Noor", there: week([[12, 15.5]], [1, 3, 5]) },
];
const WAYS: ContactWay[] = [
  { id: "write", label: "Write", usual: 95, most: 260, icon: <Mail aria-hidden /> },
  { id: "chat", label: "Chat", usual: 6, most: 25, icon: <MessageSquare aria-hidden /> },
  { id: "ring", label: "Ring", usual: 4, most: 11, icon: <Phone aria-hidden />, tel: "0117 496 0000" },
];
