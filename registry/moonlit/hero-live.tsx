"use client";

import { ArrowRight, Check, GitPullRequest, Mail, Pause, Play, Undo2 } from "lucide-react";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AvatarGroup } from "./avatar";
import { Badge } from "./badge";
import { Button, buttonVariants } from "./button";
import { CheckboxItem } from "./checkbox";
import { Stat } from "./stat";
import "./moonlit.css";
import "./block.css";
import "./hero-live.css";

/*
 * A hero whose headline works the product.
 *
 * “Write it up. Check it. Send it.” Each of those is a button, and the app underneath does what it says. It goes the
 * other way too: press Send in the app and “Send it.” lights up. So the promise and the proof are one thing, and
 * nobody has to scroll to find out whether it is true. It plays through once by itself; any touch and it is yours.
 */

export type HeroLiveProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  /** The headline, a phrase to a step: “Write it up.”, “Check it.”, “Send it.” */
  words?: string[];
  /** The level of the headline. h1, because it opens a page; lower inside another page. */
  heading?: "h1" | "h2" | "h3";
  /** One line under it. */
  sub?: React.ReactNode;
  actions?: { label: string; href: string }[];
  /** Your app, drawn for the step in hand. Call `go` from inside it and the headline follows. */
  children?: (step: number, go: (step: number) => void) => React.ReactNode;
  /** Play through the steps once when it is first seen. */
  play?: boolean;
  /** How long it stays on each, in ms. */
  stay?: number;
  onStepChange?: (step: number) => void;
};

/** A headline made of buttons, and the live app they work. */
export function HeroLive({
  words = ["Write it up.", "Check it.", "Send it."],
  heading: Heading = "h1",
  sub = "Fieldnotes turns what your team shipped this week into notes people read.",
  actions = [
    { label: "Start for free", href: "#" },
    { label: "See a sample", href: "#" },
  ],
  children = (step, go) => <ReleaseApp step={step} go={go} />,
  play = true,
  stay = 3800,
  onStepChange,
  className,
  ...props
}: HeroLiveProps) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.4 });
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  /** Playing by itself: until the last step has had its time, or a hand arrives. */
  const [running, setRunning] = useState(play);
  const live = running && seen && !reduced;

  const go = (next: number) => {
    setRunning(false);
    setStep(next);
    onStepChange?.(next);
  };
  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => {
      if (step >= words.length - 1) return setRunning(false);
      setStep(step + 1);
      onStepChange?.(step + 1);
    }, stay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, step, stay, words.length]);

  return (
    <section data-slot="moon-hero-live" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <div className="mx-auto max-w-[860px] px-1 text-center">
        <Heading className="text-[clamp(38px,8.2cqw,74px)] leading-[1.06] font-[570] tracking-[-0.047em]">
          {words.map((w, i) => (
            <span key={w}>
              {i > 0 && " "}
              <button type="button" className="moon-hero-word" aria-pressed={i === step} data-running={live && i === step ? "" : undefined} style={{ "--stay": `${stay}ms` } as React.CSSProperties} onClick={() => go(i)}>
                {w}
                <i aria-hidden />
              </button>
            </span>
          ))}
        </Heading>
        <p className="mx-auto mt-5 max-w-[34em] text-[17px]/[26px] tracking-[-0.012em] text-balance text-muted-foreground">{sub}</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          {actions.map((a, i) => (
            <a key={a.label} href={a.href} className={buttonVariants({ variant: i ? "secondary" : "primary", size: "lg", className: "h-auto min-h-11 max-w-full shrink py-2 text-[15px]" })}>
              {a.label}
              {!i && <ArrowRight className="size-4! rtl:-scale-x-100" />}
            </a>
          ))}
        </div>
      </div>
      <div ref={box} className="relative mt-12" onPointerDown={() => setRunning(false)} onFocus={() => setRunning(false)}>
        {children(step, go)}
        {play && !reduced && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={live ? "Pause" : "Play it through"}
            className="absolute end-0 -top-10 text-(--moon-subtle-foreground)"
            onPointerDown={(e) => e.stopPropagation()}
            onFocus={(e) => e.stopPropagation()}
            onClick={() => {
              if (live) return setRunning(false);
              setStep(0);
              setRunning(true);
            }}
          >
            {live ? <Pause /> : <Play />}
          </Button>
        )}
      </div>
    </section>
  );
}

/* ---- the sample app: a team's release, written up, checked and sent ---- */
type Line = { id: string; name: string; by: string; text: (string | { was: string; now: string })[] };
const LINES: Line[] = [
  { id: "412", name: "Faster search", by: "Mei", text: ["Results ", { was: "are now surfaced instantaneously", now: "arrive as you type" }, ", in every workspace."] },
  { id: "418", name: "Quiet hours", by: "Theo", text: ["Nothing is sent between the times you choose."] },
  { id: "421", name: "Long tables", by: "Ines", text: ["Exports ", { was: "no longer exhibit row loss", now: "keep their last row" }, "."] },
  { id: "409", name: "Shared folders", by: "Hana", text: ["Give a whole folder to someone in one go."] },
  { id: "415", name: "Dark charts", by: "Mei", text: ["Charts follow your theme."] },
  { id: "420", name: "New icons", by: "Theo", text: ["Forty of them, redrawn."] },
];
const CHECKS = ["Two sentences made plainer", "Every link opens", "Nothing here is still secret"];

/** Lets a button take a second line rather than push the page wider. */
const GROW = "h-auto min-h-8 min-w-0 shrink [&>span]:py-1";

function ReleaseApp({ step, go }: { step: number; go: (step: number) => void }) {
  const [picked, setPicked] = useState(["412", "418", "421"]);
  const lines = LINES.filter((l) => picked.includes(l.id));
  return (
    <div className="moon-tray mx-auto grid max-w-[1080px] gap-[5px] text-start text-[13px]/[19px] tracking-[-0.006em] @[760px]:grid-cols-[minmax(0,1fr)_236px] @[1000px]:grid-cols-[224px_minmax(0,1fr)_236px]">
      <div className="hidden px-2.5 pt-2.5 @[1000px]:block">
        <p className="font-[560]">This week’s changes</p>
        <ul className="mt-2.5 space-y-[11px]">
          {LINES.map((l) => (
            <li key={l.id} className="flex items-start justify-between gap-2">
              <CheckboxItem checked={picked.includes(l.id)} onCheckedChange={(on) => (setPicked(on ? [...picked, l.id] : picked.filter((p) => p !== l.id)), go(0))} labelClassName="text-[13px]/[18px]">
                {l.name}
              </CheckboxItem>
              <span className="text-[12px]/[18px] text-(--moon-subtle-foreground)">{l.by}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="moon-panel flex min-h-[432px] min-w-0 flex-col px-4 pt-3.5 pb-3 @[560px]:px-6">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className="font-[560]">Release 4.2</span>
          <Badge size="sm" tone={step === 2 ? "success" : step === 1 ? "warning" : "neutral"} phase={[0.3, 0.65, 1][step]}>
            {["Draft", "Being checked", "Sent"][step]}
          </Badge>
          <AvatarGroup size="xs" label="Written by" className="ms-auto" people={[{ name: "Ada Okafor", tint: "#2f5bff" }, { name: "Theo Lark", tint: "#12925a" }, { name: "Priya Nair", tint: "#e0407b" }]} />
        </div>
        <div className={cn("grid transition-[grid-template-rows,opacity] duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet)", step === 2 ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
          <p className="flex min-h-0 items-center gap-2 overflow-hidden text-[12.5px] text-muted-foreground">
            <span className="flex items-center gap-2 pt-3.5">
              <Mail className="size-3.5" aria-hidden />
              To 2,310 people, from updates@fieldnotes.example
            </span>
          </p>
        </div>
        {/* the title of the letter in the app, not of anything on the page round it */}
        <p className="mt-5 text-[21px]/[26px] font-[580] tracking-[-0.026em]">What’s new in 4.2</p>
        <ul className="mt-3.5 space-y-3">
          {lines.map((l, i) => (
            <li key={l.id} className="moon-arrive gap-4 text-[14px]/[21px] @[560px]:flex" style={{ animationDelay: `${i * 160}ms` }}>
              <span className="block w-[108px] shrink-0 font-[570]">{l.name}</span>
              <span className="text-muted-foreground">
                {l.text.map((t, j) =>
                  typeof t === "string" ? (
                    t
                  ) : (
                    <span key={j}>
                      {step < 2 && (
                        <span className="moon-hero-was" data-out={step === 1 ? "" : undefined}>
                          {t.was}
                        </span>
                      )}
                      {step === 1 && " "}
                      {step > 0 && <span className={cn(step === 1 && "moon-arrive rounded-[4px] bg-(--moon-success-soft) px-1 font-[520] text-(--moon-success)")} style={{ animationDelay: "320ms" }}>{t.now}</span>}
                    </span>
                  ),
                )}
                <span className="ms-1.5 inline-flex h-[18px] items-center gap-1 rounded-[6px] bg-(--moon-brand-soft) px-1.5 align-[1px] text-[11px] font-[560] text-(--moon-brand-text) tabular-nums">
                  <GitPullRequest className="size-2.5" aria-hidden />
                  {l.id}
                </span>
              </span>
            </li>
          ))}
          {!lines.length && <li className="text-[14px]/[21px] text-muted-foreground">Tick a change to write it up.</li>}
        </ul>
        <div className="moon-tray mt-6 hidden rounded-[14px] p-1 @[560px]:block">
          <div className="moon-panel rounded-[10px] px-4 py-3">
            <p className="flex items-center gap-2 text-[12px]/[18px] text-(--moon-subtle-foreground)">
              <Mail className="size-3.5" aria-hidden />
              Email
              <span className="ms-auto tabular-nums">{24 + lines.length * 22} words</span>
            </p>
            <p className="mt-1 font-[570]">{lines.length ? `${lines[0].name}, and ${lines.length === 1 ? "that’s all" : `${["one", "two", "three", "four", "five"][lines.length - 2]} more`}` : "Nothing to say yet"}</p>
            <p className="text-muted-foreground">Hello, here is what changed this week, in plain words.</p>
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-[12.5px] text-(--moon-subtle-foreground) tabular-nums">{lines.length} of 14 changes</span>
          {step === 2 ? (
            <Button variant="secondary" size="sm" register={false} className={GROW} onClick={() => go(0)}>
              <Undo2 className="size-3.5!" />
              Take it back
            </Button>
          ) : (
            <Button size="sm" register={false} className={GROW} disabled={!lines.length} onClick={() => go(step + 1)}>
              {step ? "Send to 2,310 people" : "Check the wording"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-[5px] @[480px]:grid-cols-2 @[760px]:grid-cols-1 @[760px]:grid-rows-[auto_1fr]">
        <div className="moon-panel px-3.5 pt-3 pb-3.5">
          <p className="font-[560]">Before it goes</p>
          <ul className="mt-2.5 space-y-2">
            {CHECKS.map((c, i) => (
              <li key={c} className={cn("flex gap-2.5 text-[12.5px]/[18px] transition-colors duration-(--moon-tempo-swap)", step ? "text-foreground" : "text-(--moon-subtle-foreground)")} style={{ transitionDelay: step === 1 ? `${500 + i * 420}ms` : "0ms" }}>
                <span className={cn("mt-px grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-(--moon-tempo-swap)", step ? "bg-(--moon-success-soft) text-(--moon-success)" : "text-transparent shadow-[inset_0_0_0_1.5px_var(--moon-border-strong)]")} style={{ transitionDelay: "inherit" }}>
                  <Check className="size-2.5" strokeWidth={3} aria-hidden />
                </span>
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div className="moon-panel flex min-h-[168px] px-3.5 pt-3 pb-4">
          {/* how the last one did, until this one has gone out and can speak for itself */}
          <Stat label={step === 2 ? "4.2, opened within a day" : "4.1, opened within a day"} value={step === 2 ? 0.614 : 0.532} format={{ style: "percent", minimumFractionDigits: 1 }} change={step === 2 ? 0.082 : 0.031} period={step === 2 ? "on 4.1" : "on 4.0"} data={step === 2 ? [8, 13, 11, 19, 17, 26, 24, 33, 38, 36, 47, 52] : [20, 24, 23, 29, 28, 31, 30, 34, 33, 37, 36, 38]} className="flex-1 [&_.moon-stat-spark]:mt-auto [&_.moon-stat-spark]:h-[42%] [&_.moon-stat-spark]:min-h-14 [&_.moon-stat-label]:text-[12.5px] [&_.moon-stat-spark]:text-(--moon-brand-text) [&_.moon-stat-spark-dot]:bg-(--moon-brand) [&_.moon-stat-spark-line]:stroke-[1.8px] [&_.moon-stat-spark-line]:[stroke-opacity:1] [&_.moon-stat-value]:mt-0.5 [&_.moon-stat-value]:text-[24px] [&_.moon-stat-value]:leading-[30px] [&_.moon-stat-value]:font-[580]" />
        </div>
      </div>
    </div>
  );
}
