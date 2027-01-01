"use client";

import { ArrowRight, Pause, Play, Undo2 } from "lucide-react";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./button";
import { CheckboxItem } from "./checkbox";
import { pack, PackingBench } from "./packing";
import type { PotKind } from "./pots";
import "./moonlit.css";
import "./block.css";
import "./hero-live.css";

/*
 * A hero whose headline works the product.
 *
 * “Pick it. Pack it. Post it.” Each of those is a button, and the app underneath does what it says. It goes the other
 * way too: press Post in the app and “Post it.” lights up. So the promise and the proof are one thing, and nobody has
 * to scroll to find out whether it is true. It plays through once by itself; any touch and it is yours.
 *
 * The app it comes with is a shop that sends pots. It is a real one as far as it goes: it finds the smallest box an
 * order fits in by trying, and says by how little the next size down is too small. Put yours in its place.
 */

export type HeroLiveProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  /** The headline, a phrase to a step: “Pick it.”, “Pack it.”, “Post it.” */
  words?: string[];
  /** The level of the headline. h1, because it opens a page; lower inside another page. */
  heading?: "h1" | "h2" | "h3";
  /** One line under it. */
  sub?: React.ReactNode;
  /** The first is the one that matters, and looks it. */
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
  words = ["Pick it.", "Pack it.", "Post it."],
  heading: Heading = "h1",
  sub = "Ferrow finds the smallest box an order fits in, and the cheapest way to send it.",
  actions = [
    { label: "Start for free", href: "#" },
    { label: "See a sample", href: "#" },
  ],
  children = (step, go) => <ShopApp step={step} go={go} />,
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
      <div className="px-1">
        <Heading className="text-[clamp(40px,8.4cqw,88px)] leading-[1.02] font-[570] tracking-[-0.052em]">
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
        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-5">
          <p className="min-w-0 flex-1 basis-[280px] text-[17px]/[26px] tracking-[-0.012em] text-pretty text-muted-foreground">
            <span className="block max-w-[30em]">{sub}</span>
          </p>
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {actions.map((a, i) => (
              <a key={a.label} href={a.href} className={buttonVariants({ variant: i ? "ghost" : "primary", size: "lg", className: "h-auto min-h-11 max-w-full shrink py-2 text-[15px]" })}>
                {a.label}
                {!i && <ArrowRight className="size-4! rtl:-scale-x-100" />}
              </a>
            ))}
            {play && !reduced && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={live ? "Pause" : "Play it through"}
                className="text-(--moon-subtle-foreground)"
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
        </div>
      </div>
      <div ref={box} className="mt-9" onPointerDown={() => setRunning(false)} onFocus={() => setRunning(false)}>
        {children(step, go)}
      </div>
    </section>
  );
}

/* ---- the sample app: a shop that sends pots, and one order ---- */
const GOODS: { kind: PotKind; name: string; price: number; kg: number }[] = [
  { kind: "vase", name: "Hare vase", price: 64, kg: 1.4 },
  { kind: "jug", name: "Milk jug", price: 38, kg: 0.8 },
  { kind: "waves", name: "Mug with waves", price: 18, kg: 0.4 },
  { kind: "spots", name: "Mug with spots", price: 18, kg: 0.4 },
  { kind: "teapot", name: "Teapot", price: 58, kg: 1.1 },
  { kind: "bowl", name: "Long table bowl", price: 46, kg: 1.2 },
  { kind: "plate", name: "Moon plate", price: 42, kg: 0.9 },
];
/** What it costs to send each size of box. */
const POSTAGE = ["£3.60", "£5.20", "£8.40", "£12.90"];
/** Lets a button take a second line rather than push the page wider. */
const GROW = "h-auto min-h-10 w-full min-w-0 shrink [&>span]:py-1.5";

function ShopApp({ step, go }: { step: number; go: (step: number) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const seen = useInView(el, { once: true, amount: 0.3 });
  const [order, setOrder] = useState<PotKind[]>(["vase", "jug", "waves", "spots"]);
  const packed = pack(order);
  const many = order.length;
  const turn = (kind: PotKind) => {
    setOrder(order.includes(kind) ? order.filter((k) => k !== kind) : [...order, kind]);
    // one more thing in the order opens the box again, but doesn’t empty it
    go(Math.min(1, step));
  };
  const called = (kind: PotKind) => GOODS.find((g) => g.kind === kind)!.name.toLowerCase();
  const [title, more] = !many
    ? ["Nothing picked yet", "Tick something, or press it on the shelf."]
    : !packed
      ? ["Too much for one box", "Take something out, or send it as two."]
      : step === 0
        ? [`${many === 1 ? "One thing" : `${["Two", "Three", "Four", "Five", "Six", "Seven"][many - 2]} things`}, ${GOODS.reduce((n, g) => n + (order.includes(g.kind) ? g.kg : 0), 0).toFixed(1)} kg`, "Tick what’s in the order, or press it on the shelf."]
        : step === 1
          ? [`Box ${packed.box + 1}, ${Math.round(packed.full * 100)}% full`, packed.out ? `One size down, and the ${called(packed.out)} won’t go in.` : "It’s the smallest there is."]
          : ["On its way", "With Ines in Porto on Thursday."];
  return (
    <div ref={el} className="moon-tray grid gap-[5px] text-[13px]/[19px] tracking-[-0.006em] @[820px]:grid-cols-[minmax(0,1fr)_258px]">
      <div className="overflow-hidden rounded-[13px]">
        {/* until somebody is looking, it is all still on the shelf */}
        <PackingBench picked={seen ? order : []} step={seen ? step : 0} onPick={turn} className="h-full [object-fit:cover]" preserveAspectRatio="xMidYMax slice" />
      </div>
      <div className="moon-panel flex flex-col px-4 pt-3.5 pb-4">
        <p className="font-[560]">Order 1042</p>
        <p className="text-muted-foreground">Ines Duarte, Porto</p>
        <ul className="mt-3 border-t pt-2.5 @[500px]:grid @[500px]:grid-cols-2 @[500px]:gap-x-6 @[820px]:block">
          {GOODS.map((g) => (
            <li key={g.kind} className="flex items-center justify-between gap-2 py-[5px]">
              <CheckboxItem checked={order.includes(g.kind)} onCheckedChange={() => turn(g.kind)} labelClassName="text-[13px]/[18px]">
                {g.name}
              </CheckboxItem>
              <span className={cn("tabular-nums transition-colors duration-(--moon-tempo-swap)", order.includes(g.kind) ? "text-foreground" : "text-(--moon-subtle-foreground)")}>£{g.price}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-4">
          <div key={`${title}${more}`} className="moon-arrive min-h-[58px]">
            <p className="text-[15px]/[21px] font-[580] tracking-[-0.016em] tabular-nums">{title}</p>
            <p className="mt-px text-muted-foreground">{more}</p>
          </div>
          {step === 2 && packed ? (
            <Button variant="secondary" register={false} className={cn(GROW, "mt-3")} onClick={() => go(0)}>
              <Undo2 className="size-3.5!" />
              Take it back
            </Button>
          ) : (
            <Button register={false} className={cn(GROW, "mt-3")} disabled={!packed || !many} onClick={() => go(step + 1)}>
              {step && packed ? `Post it for ${POSTAGE[packed.box]}` : many === 1 ? "Pack it" : `Pack all ${["two", "three", "four", "five", "six", "seven"][Math.max(0, many - 2)]}`}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
