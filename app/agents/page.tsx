import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { SiteHeader } from "@/site/shell";
import { HomeFooter } from "@/site/home/footer";
import { AgentsMdLine, CopyAgentsMd, Handoff } from "@/site/handoff";
import { partById, parts } from "@/site/catalogue";
import { groupOf } from "@/site/parts";
import { agentPrompt } from "@/site/prompt";
import { AGENT_RULES } from "@/site/agents-doc";
import { LIBRARY_NAME, REGISTRY_LIVE } from "@/site/config";

export const metadata: Metadata = { title: `For agents · ${LIBRARY_NAME}` };

const hair = "shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.12)]";

export default function AgentsPage() {
  return (
    <>
      <SiteHeader current="agents" />
      <main className="mx-auto w-full max-w-[1320px] px-6 sm:px-10">
        <header className="mx-auto flex max-w-[720px] flex-col items-center gap-5 pt-20 pb-16 text-center">
          <h1 className="text-[44px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-[56px]">
            Made for your agent, too.
          </h1>
          <p className="max-w-[540px] text-[17px] leading-[27px] text-muted-foreground text-pretty">
            Give your coding agent the list of every part, or one part at a time. Each prompt says what the part is for,
            the behaviour to keep and the rules to follow, so your agent {REGISTRY_LIVE ? "installs" : "uses"} the real thing instead of inventing a generic one.
          </p>
        </header>

        <section aria-labelledby="whole" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className={`flex flex-col gap-4 rounded-[22px] bg-card p-6 sm:p-8 ${hair}`}>
            <h2 id="whole" className="text-[20px] font-semibold tracking-[-0.02em]">
              The whole library
            </h2>
            <p className="text-[14.5px] leading-[23px] text-muted-foreground">
              A short plain-text guide: the rules, then every part with {REGISTRY_LIVE ? "its install command" : "where its source is"} and
              the address of its own page. Paste it into your agent&apos;s context, or point the agent at the URL.
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
              <CopyAgentsMd />
              <a
                href="/agents.md"
                className={`group/raw flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] text-muted-foreground quiet hover:text-foreground ${hair}`}
              >
                Open raw file
                <ArrowUpRight className="size-3.5 drift group-hover/raw:translate-x-0.5 group-hover/raw:-translate-y-0.5" />
              </a>
            </div>
          </div>
          <div className={`flex flex-col gap-4 rounded-[22px] bg-card p-6 sm:p-8 ${hair}`}>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Point your agent at it</h2>
            <p className="text-[14.5px] leading-[23px] text-muted-foreground">
              Most agents can read a URL. Ask them to fetch the guide before building UI.
            </p>
            <div className="mt-auto pt-2">
              <AgentsMdLine className="w-full" />
            </div>
          </div>
        </section>

        <section aria-labelledby="rules" className="mt-20 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
          <div>
            <h2 id="rules" className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em]">
              Rules every agent follows
            </h2>
            <p className="mt-3 max-w-[340px] text-[14.5px] leading-[23px] text-muted-foreground">
              Short, so they survive in context. They are in every prompt and at the top of agents.md.
            </p>
          </div>
          <ol className="flex flex-col">
            {AGENT_RULES.map((r, i) => (
              <li key={r} className="grid grid-cols-[32px_minmax(0,1fr)] gap-3 border-t-[0.5px] border-foreground/12 py-4">
                <span className="pt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[15px] leading-[23px]">{r}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="handoff" className="mt-20 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
          <div>
            <h2 id="handoff" className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em]">
              One handoff, start to finish
            </h2>
            <p className="mt-3 max-w-[340px] text-[14.5px] leading-[23px] text-muted-foreground text-pretty">
              agents.md tells your agent what there is. A part&apos;s prompt gives it one thing to build:{" "}
              {REGISTRY_LIVE ? "the install command" : "where its source is"}, what the part is for and the behaviour to keep. This is the Stamp&apos;s, and what your agent puts on the page.
            </p>
          </div>
          <Handoff part={partById.stamp} />
        </section>

        <section aria-labelledby="one" className="mt-20 pb-8">
          <h2 id="one" className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em]">
            One part at a time
          </h2>
          <p className="mt-3 max-w-[520px] text-[14.5px] leading-[23px] text-muted-foreground">
            Each prompt installs one part and tells your agent how to use it well.
          </p>
          <ul className={`mt-8 overflow-hidden rounded-[22px] bg-card ${hair}`}>
            {parts.map((p) => (
              <li key={p.id} className="flex items-center gap-4 border-b-[0.5px] border-foreground/8 px-5 py-3.5 last:border-0">
                <div className="min-w-0 flex-1">
                  <a
                    href={`/components/${p.id}`}
                    className="rounded-sm text-[14.5px] font-medium underline decoration-transparent underline-offset-[3px] quiet hover:decoration-current"
                  >
                    {p.name}
                  </a>
                  <p className="text-[13px] leading-[19px] text-muted-foreground text-pretty sm:truncate">{p.purpose}</p>
                </div>
                {/* an even column, with room before the button for its "Copied" to turn in */}
                <span className="mr-[56px] hidden w-[132px] shrink-0 text-[12.5px] text-muted-foreground sm:block">{groupOf[p.id]}</span>
                <CopyButton value={agentPrompt(p)} label={`Copy the ${p.name} prompt`} />
              </li>
            ))}
          </ul>
        </section>
      </main>
      <HomeFooter />
    </>
  );
}
