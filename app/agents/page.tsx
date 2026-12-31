import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/site/shell";
import { HomeFooter } from "@/site/home/footer";
import { AgentsMdLine, CopyAgentsMd, HandoffDesk } from "@/site/handoff";
import { partById } from "@/site/catalogue";
import { agentPrompt, landsIn } from "@/site/prompt";
import { pageMeta } from "@/site/seo";
import { AGENT_RULES } from "@/site/agents-doc";
import { LIBRARY_NAME, REGISTRY_LIVE, SITE_URL } from "@/site/config";

export const metadata: Metadata = pageMeta({
  title: "React components your coding agent can install",
  description: "Give Claude Code, Codex, Cursor or any agent the list of every part, or the prompt for one: the install command, the props and the rules to keep.",
  path: "/agents",
});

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

        <section aria-labelledby="handoff" className="mt-20 pb-32 sm:pb-40">
          <h2 id="handoff" className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em]">
            One part at a time
          </h2>
          <p className="mt-3 max-w-[560px] text-[14.5px] leading-[23px] text-muted-foreground text-pretty">
            Choose one. Its prompt gives your agent {REGISTRY_LIVE ? "the install command" : "the way to its source"}, what the part is for and the behaviour to keep. Then see what it puts on your page.
          </p>
          <HandoffDesk first={{ id: "stamp", prompt: agentPrompt(partById.stamp, SITE_URL), lands: landsIn(partById.stamp) }} />
        </section>
      </main>
      <HomeFooter />
    </>
  );
}
