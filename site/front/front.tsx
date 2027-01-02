"use client";

import { ArrowRight } from "lucide-react";
import { SOURCE_URL } from "@/site/config";
import { Dressed } from "@/site/demos/lazy-demo";
import { SiteFooter } from "@/site/footer";
import { HOME_PARTS } from "@/site/moon";
import { Nav } from "@/site/nav";
import { Table } from "@/site/table/table";
import { Ask } from "./ask";
import { Night } from "./night";
import { Questions } from "./questions";
import { Screens } from "./screens";
import s from "./front.module.css";

/** Their styles come in one sheet with the page (app/page.tsx). */
const dressed = new Set(HOME_PARTS);

/*
 * The home page is a day. It opens in full light on a table of things that
 * work. At the foot of it rules draw together and thicken into dusk, and then
 * it is night: the hare, on our engraving, sitting on a working app.
 */
export function Front() {
  return (
    <Dressed value={dressed}>
      <Nav waits />
      <main id="main">
        <Table />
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
