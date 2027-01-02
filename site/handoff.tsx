"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { cn } from "@/lib/utils";
import { demos } from "@/site/demos";
import { lightById, lightGroups } from "@/site/light";
import { installCommand } from "@/site/prompt";
import { finds, wordsOf } from "@/site/search";
import { CopyLine } from "@/site/copy-line";
import { isLocalOrigin, useSiteOrigin } from "@/site/origin";

const hair = "shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.14)]";

/** Both states share one box, so switching never moves the page. The new one fades in over 160 ms, opacity only. */
const panel = cn(
  "absolute inset-0 flex flex-col outline-none",
  "transition-opacity duration-(--tempo-swap) ease-(--ease-quiet)",
  "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:pointer-events-none",
);

/**
 * The well the part lands in. In light it is paper a shade under the card; in dark it is cut back to the page's own
 * ink and the sheets inside it lift a step (a scoped --card), so a sheet never melts into its frame.
 */
const well = cn(
  "relative rounded-[16px]",
  "bg-[color-mix(in_oklab,var(--background),var(--foreground)_3%)] shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.07)]",
  "dark:bg-background dark:shadow-[inset_0_0_0_0.5px_rgb(255_255_255/0.06)]",
  "dark:[--card:color-mix(in_oklab,var(--popover),var(--foreground)_4%)]",
);

/** An arrow that leans 1.5 px toward where its link goes when a mouse is on it. Still under reduced motion. */
function NudgeArrow() {
  const reduce = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      className="inline-flex"
      variants={{ off: { x: 0, y: 0 }, on: reduce ? { x: 0, y: 0 } : { x: 1.5, y: -1.5 } }}
      transition={{ type: "spring", bounce: 0, visualDuration: 0.6 }}
    >
      <ArrowUpRight className="size-3.5" />
    </motion.span>
  );
}

type Brief = { id: string; prompt: string; lands: string };

/**
 * Any part, handed to an agent: choose it on the left, and on the right is the prompt it reads, then the part as it
 * lands, live. The list has a height of its own, however many parts there are, and only the chosen prompt is fetched.
 */
export function HandoffDesk({ first }: { first: Brief }) {
  const [id, setId] = useState(first.id);
  const [q, setQ] = useState("");
  const [brief, setBrief] = useState(first);
  const known = useRef(new Map([[first.id, first]]));
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const had = known.current.get(id);
    if (had) return setBrief(had);
    const stop = new AbortController();
    fetch(`/prompt/${id}`, { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Brief>) : Promise.reject(new Error(String(r.status)))))
      .then((b) => (known.current.set(id, b), setBrief(b)))
      .catch(() => {});
    return () => stop.abort();
  }, [id]);
  const needle = q.trim().toLowerCase();
  const groups = lightGroups
    .map((g) => ({ ...g, parts: g.parts.filter((p) => !needle || finds(wordsOf(p), needle)) }))
    .filter((g) => g.parts.length);
  // up and down go through the list, from the search as well
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = [...list.current!.querySelectorAll<HTMLButtonElement>("button")];
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0 && e.key === "ArrowUp") return;
    e.preventDefault();
    (all[at + (e.key === "ArrowDown" ? 1 : -1)] ?? e.currentTarget.querySelector("input"))?.focus();
  };
  return (
    <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <div onKeyDown={onKeyDown} className={cn("flex h-[320px] min-w-0 flex-col overflow-hidden rounded-[22px] bg-card lg:h-auto lg:max-h-[676px]", hair)}>
        <label className="relative flex h-13 shrink-0 items-center border-b-[0.5px] border-foreground/12">
          <Search aria-hidden className="pointer-events-none absolute left-5 size-4 text-muted-foreground" />
          <span className="sr-only">Find a part</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a part" autoComplete="off" spellCheck={false} className="h-full w-full bg-transparent pr-4 pl-12 text-[14px] outline-none placeholder:text-muted-foreground pointer-coarse:text-[16px] [&::-webkit-search-cancel-button]:hidden" />
        </label>
        <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 [scrollbar-width:thin]">
          {groups.map((g) => (
            <div key={g.id} role="group" aria-label={g.title}>
              <p aria-hidden className="sticky top-0 z-1 bg-card px-3 pt-4 pb-1.5 text-[12px] text-muted-foreground">{g.title}</p>
              {g.parts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={p.id === id}
                  onClick={() => setId(p.id)}
                  className="flex min-h-9 w-full items-center rounded-[10px] px-3 text-left text-[14px] outline-none quiet hover:bg-foreground/[0.04] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring aria-pressed:bg-foreground/[0.07] aria-pressed:font-medium pointer-coarse:min-h-11"
                >
                  {p.name}
                </button>
              ))}
            </div>
          ))}
          {!groups.length && <p className="px-3 pt-5 text-[14px] text-muted-foreground">No part matches “{q.trim()}”.</p>}
        </div>
      </div>
      <Handoff brief={brief} />
    </div>
  );
}

/** One of them, in two stable states: the prompt, then the part as it lands. The command stays put above both. */
function Handoff({ brief }: { brief: Brief }) {
  const [tab, setTab] = useState<"prompt" | "result">("prompt");
  const { prompt, lands } = brief;
  const part = lightById[brief.id];
  const demo = demos[part.id];
  const command = installCommand(part.id);

  return (
    <div className={cn("flex min-w-0 flex-col overflow-hidden rounded-[22px] bg-card", hair)}>
      {/* 1. the instruction: the command, steady in both states */}
      <div className="flex flex-col gap-2 border-b-[0.5px] border-foreground/12 px-5 pt-4 pb-4">
        <p className="text-[14.5px] font-medium">{part.name}</p>
        <div className="flex items-start gap-3">
          <span aria-hidden className="pt-[7px] font-mono text-[12.5px] text-muted-foreground select-none">
            $
          </span>
          <code className="min-w-0 flex-1 pt-[7px] font-mono text-[12.5px] leading-[19px] text-foreground select-all [overflow-wrap:anywhere]">
            {/* wrap after a slash or a space, never mid-word unless it must */}
            {command.split(/(?<=\/)/).map((piece, i) => (
              <Fragment key={i}>
                {i > 0 && <wbr />}
                {piece}
              </Fragment>
            ))}
          </code>
          <CopyButton value={command} label={`Copy: ${command}`} />
        </div>
      </div>

      {/* 2. the action, 3. the result */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} variant="underline" className="gap-0">
        <TabsList aria-label={`${part.name} handoff`} className="mx-5 mt-1 gap-4 border-foreground/10">
          <TabsTab value="prompt">The prompt</TabsTab>
          <TabsTab value="result">What lands</TabsTab>
        </TabsList>
        <div className="relative h-[520px] sm:h-[500px]">
          <BaseTabs.Panel value="prompt" tabIndex={-1} className={panel}>
            <div className="flex items-center justify-between gap-3 py-2 pr-3 pl-5">
              <span className="text-[13px] text-muted-foreground">What your agent reads</span>
              <CopyButton value={prompt} variant="label" label={`Copy prompt for ${part.name}`} className="bg-transparent font-normal shadow-none">
                Copy prompt
              </CopyButton>
            </div>
            <pre
              tabIndex={0}
              aria-label={`The ${part.name} prompt`}
              className="min-h-0 flex-1 overflow-auto px-5 pb-5 font-mono text-[12.5px] leading-[21px] whitespace-pre-wrap text-muted-foreground outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
              {prompt}
            </pre>
          </BaseTabs.Panel>
          <BaseTabs.Panel value="result" tabIndex={-1} className={cn(panel, "gap-3 p-1.5")}>
            <div className={cn(well, "flex min-h-0 flex-1 overflow-auto px-4 py-5 [scrollbar-width:thin]")}>
              <div className="relative m-auto w-full max-w-[640px]">
                <demo.Proof key={part.id} state={part.first} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3.5 pb-2.5">
              <span className="font-mono text-[11.5px] text-muted-foreground">{lands}</span>
              <motion.a
                href={`/components/${part.id}`}
                initial="off"
                animate="off"
                whileHover="on"
                className="inline-flex h-8 items-center gap-1.5 rounded-full text-[13.5px] text-muted-foreground outline-none quiet hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Open the {part.name} docs
                <NudgeArrow />
              </motion.a>
            </div>
          </BaseTabs.Panel>
        </div>
      </Tabs>
    </div>
  );
}

/**
 * "Read <this site>/agents.md, …" built from the origin the visitor is on, so
 * the copied line works wherever they found it. Keyed by origin: the swap
 * after hydration remounts the line instead of rolling the text.
 */
export function AgentsMdLine({ className }: { className?: string }) {
  const origin = useSiteOrigin();
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      {origin ? (
        <CopyLine key={origin} value={`Read ${origin}/agents.md, then use its components for this UI.`} />
      ) : (
        // the server has no address to offer: hold the line's place, never print a stand-in
        <div aria-hidden className="h-11 rounded-xl shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.16)]" />
      )}
      {isLocalOrigin(origin) && (
        <p className="text-[12.5px] leading-[19px] text-muted-foreground text-pretty">
          This address is on your own machine, so only an agent running here can open it. For any other agent, copy agents.md and paste it in.
        </p>
      )}
    </div>
  );
}

/** Copies the whole agents.md, with every source address absolute on the visitor's origin. */
export function CopyAgentsMd() {
  return (
    <CopyButton
      value={() => fetch("/agents.md").then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))}
      variant="label"
      label="Copy agents.md, the whole file"
      className="h-10 gap-2 rounded-full bg-transparent pr-4 pl-3.5 text-[13.5px] font-normal shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.2)] hover:bg-foreground/[0.04]"
    >
      Copy agents.md
    </CopyButton>
  );
}
