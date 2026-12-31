import type { Metadata } from "next";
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

export default function AgentsPage() {
  return (
    <>
      <SiteHeader current="agents" />
      <main className="mx-auto w-full max-w-[1320px] px-6 sm:px-10">
        <header className="flex flex-col gap-4 pt-16 sm:pt-20">
          <h1 className="text-[40px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-[48px]">
            Made for your agent, too.
          </h1>
          <p className="max-w-[560px] text-[16px] leading-[25px] text-muted-foreground text-pretty">
            Tell your coding agent to read one file. It has every part in it: {REGISTRY_LIVE ? "the install command" : "where its source is"}, what the part is
            for, and the rules to keep. So it {REGISTRY_LIVE ? "installs" : "uses"} the real thing and doesn&apos;t invent its own.
          </p>
          <div className="mt-3 flex max-w-[720px] flex-col gap-3">
            <AgentsMdLine className="w-full" />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <CopyAgentsMd />
              <a href="/agents.md" className="rounded-[4px] py-1 text-[14px] text-muted-foreground underline decoration-foreground/30 underline-offset-[3px] quiet hover:text-foreground hover:decoration-foreground">
                See the file
              </a>
            </div>
          </div>
        </header>

        <section aria-labelledby="handoff" className="mt-20">
          <h2 id="handoff" className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">
            Or one part at a time
          </h2>
          <p className="mt-3 max-w-[560px] text-[15px] leading-[23px] text-muted-foreground text-pretty">
            Choose one and copy its prompt. Then look at what it will put on your page.
          </p>
          <HandoffDesk first={{ id: "stamp", prompt: agentPrompt(partById.stamp, SITE_URL), lands: landsIn(partById.stamp) }} />
        </section>

        <section aria-labelledby="rules" className="mt-20 max-w-[720px] pb-32 sm:pb-40">
          <h2 id="rules" className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">
            The rules in every prompt
          </h2>
          <ul className="mt-5 flex list-disc flex-col gap-2.5 pl-[18px] text-[15px] leading-[23px] marker:text-muted-foreground">
            {AGENT_RULES.map((r) => (
              <li key={r} className="pl-1.5">{r}</li>
            ))}
          </ul>
        </section>
      </main>
      <HomeFooter />
    </>
  );
}
