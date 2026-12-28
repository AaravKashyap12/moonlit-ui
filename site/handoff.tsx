"use client";

import { Fragment, useState } from "react";
import { motion } from "motion/react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { cn } from "@/lib/utils";
import { demos } from "@/site/demos";
import { partById } from "@/site/catalogue";
import { agentPrompt, installCommand, landsIn, sourceHref } from "@/site/prompt";
import { agentsDoc } from "@/site/agents-doc";
import { LIBRARY_NAME, REGISTRY_LIVE } from "@/site/config";
import { NudgeArrow, WELL } from "@/site/surface";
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
 * One component handed to an agent, in two stable states: the prompt it
 * reads, then the part as it lands, live, with its docs. The install command
 * stays put above both. Tab order runs instruction, action, result.
 */
export function Handoff({ id = "stamp", className }: { id?: string; className?: string }) {
  const [tab, setTab] = useState<"prompt" | "result">("prompt");
  const origin = useSiteOrigin();
  const part = partById[id];
  const demo = demos[id];
  if (!part || !demo) return null;
  const command = installCommand(part);
  // the prompt names the source's full address once the origin is known
  const prompt = agentPrompt(part, origin || undefined);
  const lands = landsIn(part);

  return (
    <div className={cn("flex min-w-0 flex-col overflow-hidden rounded-[22px] bg-card", hair, className)}>
      {/* 1. the instruction: the command, steady in both states. With no registry yet, it says so instead. */}
      <div className="flex flex-col gap-2 border-b-[0.5px] border-foreground/12 px-5 pt-4 pb-4">
        <p className="font-mono text-[11.5px] text-muted-foreground">handoff · {part.id}</p>
        {REGISTRY_LIVE ? (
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
        ) : (
          <p className="text-[13.5px] leading-[21px] text-muted-foreground text-pretty">
            <span className="text-foreground">No install command yet.</span> The {LIBRARY_NAME} registry is not published, so the prompt
            sends your agent to the{" "}
            <a href={sourceHref(part)} className="link-ink">
              {part.name} source
            </a>{" "}
            instead.
          </p>
        )}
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
            <div className={cn(WELL, "flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-5")}>
              <div className="relative w-full max-w-[320px]">
                <demo.Proof state={part.states[0]?.id ?? "default"} />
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
      value={() => agentsDoc(window.location.origin)}
      variant="label"
      label="Copy agents.md, the whole file"
      className="h-10 gap-2 rounded-full bg-transparent pr-4 pl-3.5 text-[13.5px] font-normal shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.2)] hover:bg-foreground/[0.04]"
    >
      Copy agents.md
    </CopyButton>
  );
}
