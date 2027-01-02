"use client";

import { ArrowRight } from "lucide-react";
import { SOURCE_URL } from "@/site/config";
import { Dressed } from "@/site/demos/lazy-demo";
import { SiteFooter } from "@/site/footer";
import { Ask } from "@/site/front/ask";
import { Night } from "@/site/front/night";
import { Questions } from "@/site/front/questions";
import { Screens } from "@/site/front/screens";
import s from "@/site/front/front.module.css";
import { HOME_PARTS } from "@/site/moon";
import { Nav } from "@/site/nav";
import { More } from "@/site/table/table";
import table from "@/site/table/table.module.css";

/** The home page as it is, with another first screen on it. `also`: what that screen shows and the page didn't. */
export function Home({ first, also = [] }: { first: React.ReactNode; also?: string[] }) {
  return (
    <Dressed value={new Set([...HOME_PARTS, ...also])}>
      <Nav waits />
      <main id="main">
        {first}
        <section aria-label="More from the table" className={table.table}><More /></section>
        <Screens />
        <div className="pt-36 sm:pt-52"><Ask /></div>
        <div className="pt-20 sm:pt-28"><Questions /></div>
        <Night>
          <h2 className={s.head}>Interfaces that work<br />at any hour.</h2>
          <p className="mt-4 max-w-[42ch] text-[16px]/[24px] text-pretty text-[#a9b2c6]">Everything that works in this window is a part you can take. The dark was drawn for them, too.</p>
          <div className="mt-6 flex items-center gap-2.5 max-sm:gap-2">
            <a href="/components" className={s.go}>Browse components<ArrowRight aria-hidden className="size-4" /></a>
            <a href={SOURCE_URL} className={s.plain}><span className="max-sm:hidden">Free and open source</span><span className="sm:hidden">Open source</span></a>
          </div>
        </Night>
      </main>
      <SiteFooter picture={false} />
    </Dressed>
  );
}
