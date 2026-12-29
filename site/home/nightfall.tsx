"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionTemplate, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { demos } from "@/site/demos";
import { WhenIdle } from "@/site/demos/lazy-demo";
import { partById } from "@/site/catalogue";

/*
 * The everyday parts on one table, and night coming over it. The same table is
 * laid twice, once on paper and once on ink, and scrolling draws the line
 * between them up the window. Nothing explains the dark theme; it is just what
 * happens when it gets dark. The page stays dark from here to the end.
 *
 * The table is held still only while night comes over it, four fifths of a
 * window. Then it lets go and scrolls like anything else.
 *
 * The parts work: the day's until the night has come over them, the night's
 * from then on, so there is only ever one of each to reach. They lie on the
 * page without cards round them, as the pieces above do.
 *
 * On an ink page it is night already, so nothing is held.
 */

const COLUMNS: [id: string, state?: string][][] = [
  [["composer"], ["tabs"], ["meter"]],
  [["chart"], ["date", "calendar"], ["otp"]],
  [["stat"], ["choice"]],
];
type Words = { title: string; copy: string };
const DAY: Words = { title: "Drawn for daylight.", copy: "Charts, dates and messages, at work together on one page." };
const NIGHT: Words = { title: "Drawn for the dark.", copy: "Not the light one turned inside out. Every part has its own night." };

/** A demo brings its own card; here the paper is the card, so each gives up its colour, its width and its middle place and lines up with the rest of its column. */
const BARE = "[&>*>*]:mx-0! [&>*>*]:max-w-none! [&>*>*]:bg-transparent [&>*>*]:shadow-none";
/** Those whose padding is on the card itself, brought to the 20 px the others keep inside. */
const INSET: Record<string, string> = { tabs: "[&>*>*]:px-5!", meter: "[&>*>*]:px-5!", chart: "[&>*>*]:px-5! [&>*>*]:pt-4!", otp: "[&>*>*]:px-5!", choice: "[&>*>*]:px-5!" };

/** `night`: what it says instead when the reader's page is dark to begin with. `live`: this is the one in use. */
function Table({ title, copy, night, live }: { night?: Words; live: boolean } & Words) {
  return (
    <div inert={!live} className="flex flex-col items-center pt-[max(104px,14svh)] pb-24 sm:pb-32">
      <div className="w-full max-w-[1320px] px-6 text-center">
        <div className={cn(night && "[html.dark_&]:hidden")}>
          <p className="display text-[clamp(44px,7vw,104px)]">{title}</p>
          <p className="lede mx-auto mt-5 max-w-[46ch] text-muted-foreground">{copy}</p>
        </div>
        {night && (
          <div className="hidden [html.dark_&]:block">
            <p className="display text-[clamp(44px,7vw,104px)]">{night.title}</p>
            <p className="lede mx-auto mt-5 max-w-[46ch] text-muted-foreground">{night.copy}</p>
          </div>
        )}
      </div>
      <div className="mt-12 grid w-full max-w-[1320px] grid-cols-1 items-start gap-x-2 px-1 sm:px-5 md:grid-cols-2 xl:grid-cols-3">
        {COLUMNS.map((column, c) => (
          <div key={c} className={cn("flex min-w-0 flex-col gap-10", c === 1 && "max-md:hidden", c === 2 && "max-xl:hidden")}>
            {column.map(([id, state]) => {
              const Part = demos[id].Proof;
              return (
                <div key={id} className={cn("min-w-0", BARE, INSET[id])}>
                  <Part state={state ?? partById[id].states[0]?.id ?? "default"} />
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <a
        href="/components"
        className="group/all mt-16 inline-flex h-12 items-center gap-2.5 rounded-full bg-foreground pr-5 pl-6 text-[15px] font-medium whitespace-nowrap text-background outline-none quiet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring active:scale-[0.97] sm:mt-20"
      >
        See every component
        <ArrowRight aria-hidden className="size-4 drift group-hover/all:translate-x-0.5" />
      </a>
    </div>
  );
}

/** Rules that thicken until they meet: how the engraver in the pamphlet draws dusk. */
function Dusk() {
  const n = 19;
  return (
    <svg aria-hidden viewBox="0 0 100 190" preserveAspectRatio="none" className="block h-[190px] w-full text-[#100f0e]">
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / n;
        // rounded, so the server and the browser agree to the last digit
        const h = Math.round(1000 * t ** 1.7) / 100;
        return <rect key={i} x="0" width="100" y={+(i * 10 + 10 - h).toFixed(2)} height={h + (i === n - 1 ? 1 : 0)} fill="currentColor" />;
      })}
    </svg>
  );
}

/** Anything the keyboard can be on. */
const REACHED = "a, button, input, textarea, select, [tabindex]";

export function Nightfall() {
  const hold = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: hold, offset: ["start start", "end end"] });
  // where the night's edge is, in window heights from the top: below the window, then up past its head
  const edge = useTransform(scrollYProgress, [0, 0.94], [121, -2]);
  const cover = useTransform(edge, (e) => Math.max(0, Math.min(100, e)));
  const clip = useMotionTemplate`inset(${cover}svh 0 0 0)`;
  const dusk = useMotionTemplate`${edge}svh`;

  const [fallen, setFallen] = useState(false);
  const byDay = useRef<HTMLDivElement>(null);
  const byNight = useRef<HTMLDivElement>(null);
  /** Which part had the keyboard as the light changed, counted along the table, so its other self can take over. */
  const hand = useRef(-1);
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const now = p > 0.7;
    if (now === fallen) return;
    const from = (now ? byDay : byNight).current;
    const focused = document.activeElement;
    hand.current = from && focused && from.contains(focused) ? [...from.querySelectorAll(REACHED)].indexOf(focused) : -1;
    setFallen(now);
  });
  useEffect(() => {
    if (hand.current < 0) return;
    const to = (fallen ? byNight : byDay).current;
    (to?.querySelectorAll<HTMLElement>(REACHED)[hand.current])?.focus({ preventScroll: true });
    hand.current = -1;
  }, [fallen]);
  // an ink page has only the first table, so that one stays in use
  const [ink, setInk] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setInk(root.classList.contains("dark"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  const day = ink || !fallen;

  return (
    <WhenIdle value>
      <section id="everyday" aria-labelledby="everyday-title" className="relative">
        <h2 id="everyday-title" className="sr-only">
          The everyday parts, drawn for light and for dark
        </h2>
        {/* a window, and the four fifths of one that the table is held for */}
        <div ref={hold} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[180svh]" />
        <div className="sticky top-0 overflow-clip">
          <div ref={byDay} className="relative isolate">
            <Table title={DAY.title} copy={DAY.copy} night={NIGHT} live={day} />
          </div>
          <motion.div ref={byNight} style={{ clipPath: clip }} className="dark absolute inset-0 isolate bg-background text-foreground [html.dark_&]:hidden">
            <Table title="Drawn again for the dark." copy={NIGHT.copy} live={!day} />
          </motion.div>
          <motion.div data-night-edge style={{ y: dusk }} className="pointer-events-none absolute inset-x-0 top-0 -translate-y-full [html.dark_&]:invisible">
            <Dusk />
          </motion.div>
        </div>
        <div aria-hidden className="h-[80svh] [html.dark_&]:hidden" />
      </section>
    </WhenIdle>
  );
}
