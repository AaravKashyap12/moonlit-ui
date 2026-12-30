"use client";

import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SOURCE_URL } from "@/site/config";
import { Ask } from "@/site/home/ask";
import { HomeFooter } from "@/site/home/footer";
import { Questions } from "@/site/home/questions";
import { Nav } from "@/site/nav";
import { Table } from "@/site/table/table";
import { Night } from "./night";
import { Screens } from "./screens";
import s from "./front.module.css";

/*
 * The home page is a day. It opens in full light on a table of things that
 * work. At the foot of it rules draw together and thicken into dusk, and then
 * it is night: the hare, on our engraving, sitting on a working app.
 */
export function Front() {
  return (
    <>
      <Nav current="home" />
      <main id="main">
        <Table />
        <Screens />
        <div className={s.rest}>
          <div className="pt-36 sm:pt-52"><Ask /></div>
          <div className="pt-20 sm:pt-28"><Questions /></div>
        </div>
        <Night>
          <h2 className={s.head}>Interfaces that work<br />at any hour.</h2>
          <p className="mt-4 max-w-[42ch] text-[16px]/[24px] text-pretty text-[#a9b2c6]">Everything that works in this window is a part you can take. The dark was drawn for them, too.</p>
          <div className="mt-6 flex items-center gap-2.5 max-sm:gap-2">
            <a href="/components" className={s.go}>Browse components<ArrowRight aria-hidden className="size-4" /></a>
            <a href={SOURCE_URL} className={s.plain}><span className="max-sm:hidden">Free and open source</span><span className="sm:hidden">Open source</span></a>
          </div>
        </Night>
      </main>
      <div className={cn(s.rest, s.end)}>
        <HomeFooter dusk={false} picture={false} />
      </div>
    </>
  );
}
