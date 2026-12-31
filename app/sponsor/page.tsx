import type { Metadata } from "next";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { AUTHOR } from "@/site/config";
import { HomeFooter } from "@/site/home/footer";
import { A, Title, Words } from "@/site/letter";
import { pageMeta } from "@/site/seo";
import { sheet } from "@/site/moon";
import { SiteHeader } from "@/site/shell";
import { SponsorLink, Supporters } from "@/site/supporters";

export const metadata: Metadata = pageMeta({ title: "Sponsor the library", description: "Moonlit UI is free and open source, and stays that way. Help with money, with credits or tools, or by saying hello.", path: "/sponsor" });

const write = `mailto:${AUTHOR.email}?subject=${encodeURIComponent("Helping Moonlit UI")}`;

/** Three ways to help, and a picture that everybody who does has one stitch in. */
export default function Sponsor() {
  return (
    <>
      <link rel="stylesheet" href={sheet("sampler")} precedence="moon" />
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1320px] grid-cols-1 gap-x-20 gap-y-14 px-6 pt-16 pb-32 sm:px-10 sm:pt-20 sm:pb-40 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <div className="max-w-[600px]">
          <Title>Help keep it going</Title>
          <Words className="mt-4">Moonlit UI is free, all of it, and it stays free. If it saved you some work, here are three ways to give something back.</Words>
          <dl className="mt-10 [&>div]:border-t-[0.5px] [&>div]:border-foreground/14 [&>div]:py-7">
            <div>
              <dt className="text-[17px] leading-6 font-semibold tracking-[-0.015em]">Money</dt>
              <dd className="mt-1.5">
                <Words>Once, or every month, through GitHub.</Words>
                <SponsorLink className="mt-4" />
              </dd>
            </div>
            <div>
              <dt className="text-[17px] leading-6 font-semibold tracking-[-0.015em]">Credits, tools or a place to run things</dt>
              <dd className="mt-1.5">
                <Words>Hosting, phones to test on, credits for something you make: they help as much as money does.</Words>
                <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-[16px] leading-[26px]">
                  <A href={write}>{AUTHOR.email}</A>
                  <CopyButton value={AUTHOR.email} label="Copy the address" />
                </p>
              </dd>
            </div>
            <div>
              <dt className="text-[17px] leading-6 font-semibold tracking-[-0.015em]">A message</dt>
              <dd className="mt-1.5">
                <Words>
                  Tell me what you made with it, or what you wish it had: <A href={`https://x.com/${AUTHOR.x}`}>@{AUTHOR.x} on X</A>.
                </Words>
              </dd>
            </div>
          </dl>
        </div>
        <div className="max-w-[460px] lg:pt-2">
          <Supporters />
          <Words className="mt-4 text-[14px] leading-[22px]">Everyone who helps gets a stitch in this picture, with their name on it if they like. The first one is waiting to be sewn.</Words>
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
