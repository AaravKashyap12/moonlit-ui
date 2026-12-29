"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { cn } from "@/lib/utils";
import { CopyLine } from "@/site/copy-line";
import { HandUnderline } from "@/site/hand";
import { AGENTS, type Agent } from "@/site/home/home-data";
import { LogoImage } from "@/site/home/logo-image";
import { Way } from "@/site/home/tracks";
import { useSiteOrigin } from "@/site/origin";

/*
 * One sentence with a gap in it. The agent's name sits in the gap, as its owner
 * draws it. When the sentence is first read the name changes twice, so it is
 * plain that it can, and then it rests; after that it changes only when the
 * reader chooses. One name leaves before the next arrives, and the words move
 * apart in between. Under it, the request in the form that agent takes.
 */

const WISH = "put the Folio on my home page.";
const requestFor = (origin: string) => `Read ${origin}/agents.md, then ${WISH}`;
/** The names it tries on first, ending on the one it keeps, and how long each stays (under five seconds in all). */
const TRIES = ["zed", "codex", "claude-code"];
const STAY = 1500;

function Send({ agent, request }: { agent: Agent; request: string }) {
  return (
    <div key={agent.id} className="flex w-full flex-col items-center gap-4 transition-opacity duration-(--tempo-swap) ease-(--ease-quiet) starting:opacity-0">
      {"link" in agent.open ? (
        <>
          <div className="flex items-center gap-1 max-sm:flex-col">
            <a
              href={agent.open.link(request)}
              className="group/open inline-flex h-12 items-center gap-2 rounded-full bg-foreground pr-5 pl-6 text-[15px] font-medium whitespace-nowrap text-background outline-none quiet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring active:scale-[0.97]"
            >
              Open in {agent.name}
              <ArrowUpRight aria-hidden className="size-4 drift group-hover/open:translate-x-px group-hover/open:-translate-y-px" />
            </a>
            <CopyButton value={request} variant="label" label="Copy the request" className="h-12 rounded-full bg-transparent px-5 text-[15px] font-normal shadow-none">
              Copy
            </CopyButton>
          </div>
          <p className="text-[14px] leading-5 text-muted-foreground">It opens with the request written in. Nothing is sent until you say so.</p>
        </>
      ) : (
        <>
          <CopyLine value={agent.open.command(request)} className="w-full max-w-[520px]" />
          <p className="text-[14px] leading-5 text-muted-foreground">Run it in your project’s folder.</p>
        </>
      )}
    </div>
  );
}

export function Ask() {
  const [id, setId] = useState(AGENTS[0].id);
  const agent = AGENTS.find((a) => a.id === id) ?? AGENTS[0];
  const request = requestFor(useSiteOrigin());
  const line = useRef<HTMLHeadingElement>(null);
  const chosen = useRef(false);
  const reduce = useReducedMotion();
  const [scale, setScale] = useState(2.3);

  useEffect(() => {
    const el = line.current;
    if (!el) return;
    const size = () => setScale(parseFloat(getComputedStyle(el).fontSize) / 41);
    size();
    addEventListener("resize", size);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => removeEventListener("resize", size);
    const timers: number[] = [];
    // the first name goes in while the sentence is still out of sight
    if (el.getBoundingClientRect().top > innerHeight) setId(TRIES[0]);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        TRIES.forEach((t, i) => timers.push(window.setTimeout(() => chosen.current || setId(t), i * STAY)));
      },
      { rootMargin: "0px 0px -22% 0px", threshold: 1 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach((t) => clearTimeout(t));
      removeEventListener("resize", size);
    };
  }, []);

  const wide = agent.logo.h * agent.logo.ratio * scale;
  return (
    <section id="ask" aria-labelledby="ask-title" className="relative scroll-mt-24">
      <Way at={[0.9, 0.02]} phone="leap" />
      <Way at={[0.955, 0.4]} phone="out" />
      <Way at={[0.93, 0.86]} phone="out" />
      <div className="mx-auto flex w-full max-w-[1320px] flex-col items-center px-6 text-center sm:px-10">
        <h2 id="ask-title" ref={line} className="display text-[clamp(44px,7.4vw,112px)]">
          <span className="sr-only">Ask your agent for one.</span>
          <span aria-hidden className="flex flex-wrap items-center justify-center gap-x-[0.24em] gap-y-[0.1em]">
            <span>Ask</span>
            <motion.span
              className="relative inline-grid h-[0.98em] place-items-center"
              initial={false}
              animate={{ width: wide }}
              transition={reduce ? { duration: 0 } : { duration: 0.46, delay: 0.16, ease: [0.42, 0, 0.1, 1] }}
            >
              <AnimatePresence initial={false} mode="wait">
                <motion.span
                  key={agent.id}
                  className="absolute inset-0 grid place-items-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.36, delay: reduce ? 0 : 0.26 } }}
                  exit={{ opacity: 0, transition: { duration: 0.18 } }}
                >
                  <LogoImage logo={agent.logo} name="" scale={scale} />
                </motion.span>
              </AnimatePresence>
              <HandUnderline inView delay={300} className="absolute -bottom-[0.1em] left-[-1%] h-[0.16em] w-[102%] text-foreground/45" />
            </motion.span>
            {/* on a phone the names differ too much to share a line with what follows: it always starts a new one */}
            <span className="max-sm:w-full">for one.</span>
          </span>
        </h2>

        <fieldset className="mt-14 flex max-w-[820px] flex-wrap items-center justify-center gap-x-12 gap-y-3 sm:mt-20 max-sm:gap-x-7">
          <legend className="sr-only">Your coding agent</legend>
          {AGENTS.map((a) => (
            <label key={a.id} className="group/agent relative grid h-14 cursor-pointer place-items-center max-sm:h-12">
              <input
                type="radio"
                name="agent"
                value={a.id}
                checked={a.id === id}
                onChange={() => {
                  chosen.current = true;
                  setId(a.id);
                }}
                className="peer sr-only"
              />
              <span className="drift group-hover/agent:-translate-y-0.5 max-sm:[zoom:0.86]">
                <LogoImage logo={a.logo} name={a.name} />
              </span>
              {/* a dot of ink under the one in the sentence */}
              <span aria-hidden className="absolute -bottom-0.5 left-1/2 size-[5px] -translate-x-1/2 scale-0 rounded-full bg-foreground transition-[scale] duration-(--tempo-mark) ease-(--ease-quiet) peer-checked:scale-100" />
              <span aria-hidden className="absolute -inset-x-3 inset-y-0 rounded-lg outline-ring peer-focus-visible:outline-2 peer-focus-visible:outline-solid" />
            </label>
          ))}
        </fieldset>

        <p className="lede mt-14 italic sm:mt-16">“Read agents.md, then {WISH}”</p>
        <div className="mt-7 flex min-h-[104px] w-full justify-center max-sm:min-h-[156px]">
          <Send agent={agent} request={request} />
        </div>
        <p className={cn("mt-10 text-[13px] leading-5 text-muted-foreground")}>
          Logos belong to their owners, who have not endorsed this library.{" "}
          <a href="/agents" className="link-ink">
            More for agents
          </a>
        </p>
      </div>
    </section>
  );
}
