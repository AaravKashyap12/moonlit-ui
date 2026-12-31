import type { Metadata } from "next";
import { AUTHOR, ISSUES_URL, SOURCE_URL } from "@/site/config";
import { HomeFooter } from "@/site/home/footer";
import { A, Part, Title, Words } from "@/site/letter";
import { pageMeta } from "@/site/seo";
import { SiteHeader } from "@/site/shell";

export const metadata: Metadata = pageMeta({ title: "About the library", description: "Who makes Moonlit UI, why, what it stands on, and what stays true: all of it is free and open source.", path: "/about" });

/** Who, why, on whose shoulders, and how to reach them. */
export default function About() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1320px] px-6 pt-16 pb-32 sm:px-10 sm:pt-20 sm:pb-40">
        <div className="max-w-[640px]">
          <Title>About</Title>
          <p className="mt-6 text-[21px] leading-[31px] tracking-[-0.014em] text-pretty">
            Moonlit UI is made by <A href={AUTHOR.href}>{AUTHOR.name}</A>. I started it because I wanted people’s AI agents to have good taste to borrow, and good parts to build with.
          </p>
          <Part title="What it tries to do">
            <Words>
              Each part shows you one thing you’d want to know. <A href="/components/seats">The seat picker</A> shows the stage from the seat. <A href="/components/password">The password field</A> says what your password is worth to somebody guessing. <A href="/components/gantt">The Gantt chart</A> shows what one late task does to the finish.
            </Words>
          </Part>
          <Part title="What it stands on">
            <Words>
              Most parts are built on <A href="https://base-ui.com">Base UI</A>, and some use <A href="https://motion.dev">Motion</A>. Twelve are adapted from <A href="https://uiarc.dev">Arc&nbsp;UI</A> by Elia Kuratli, whose licence travels with them. Thank you.
            </Words>
          </Part>
          <Part title="What stays true">
            <Words>
              All of it is free and open source, under the <A href={`${SOURCE_URL}/blob/main/LICENSE`}>MIT licence</A>. There is no paid version, and there won’t be one. If you’d like to help it along, <A href="/sponsor">here is how</A>.
            </Words>
          </Part>
          <Part title="Say hello">
            <Words>
              Something broken, or missing? <A href={ISSUES_URL}>Open an issue</A>. For anything else, write to <A href={`mailto:${AUTHOR.email}`}>{AUTHOR.email}</A> or find me on X, <A href={`https://x.com/${AUTHOR.x}`}>@{AUTHOR.x}</A>.
            </Words>
          </Part>
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
