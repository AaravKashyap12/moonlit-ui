"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Ask } from "@/site/home/ask";
import { HomeFooter } from "@/site/home/footer";
import { Questions } from "@/site/home/questions";
import { Nav } from "@/site/nav";
import { SOURCE_URL } from "@/site/config";
import { Sheet } from "@/site/sheet/sheet";
import { App } from "./app";
import { Dawn } from "./dawn";
import { Screens } from "./screens";
import s from "./front.module.css";

/*
 * The home page is a day. It opens at night, on our own engraving, with the
 * hare sitting on a working app. The night is drawn in ruled lines; going down
 * the page they thin out into morning, and the last of them are the rules of
 * the sheet, where everything can be used.
 */
export function Front() {
  const window_ = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    let was = true;
    const look = () => {
      const box = window_.current!.getBoundingClientRect();
      // morning reaches the window as its foot comes up past the middle of the screen; on an ink page it never does
      const at = root.classList.contains("dark") || box.bottom > innerHeight * (was ? 0.5 : 0.56);
      if (at === was) return;
      was = at;
      // straight on the element: only its colours change, so nothing in it is drawn again by React
      window_.current!.classList.toggle("dark", at);
      window_.current!.classList.toggle("light", !at);
    };
    look();
    addEventListener("scroll", look, { passive: true });
    const mo = new MutationObserver(look);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => { removeEventListener("scroll", look); mo.disconnect(); };
  }, []);
  return (
    <>
      <Nav current="home" night wide />
      <main id="main">
        <section className={s.night}>
          <div className={s.scene}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/night.avif" alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/night.avif" alt="" className={s.stars} />
          </div>
          <Dawn className={s.dawn} />
          <span aria-hidden data-morning className={s.morning} />
          <div className="mx-auto max-w-[1240px] px-4 sm:px-8">
            <div className={cn(s.words, "dark flex h-(--sill) max-w-[620px] flex-col pt-[104px] text-foreground")}>
              <h1 className={s.head}>Interfaces that work<br />at any hour.</h1>
              <p className="mt-4 max-w-[42ch] text-[16px]/[24px] text-pretty text-[#a9b2c6]">Free React components, and whole screens made from them.</p>
              <div className="mt-6 flex items-center gap-2.5 max-sm:gap-2">
                <a href="/components" className={s.go}>Browse components<ArrowRight aria-hidden className="size-4" /></a>
                <a href={SOURCE_URL} className={s.plain}><span className="max-sm:hidden">Free and open source</span><span className="sm:hidden">Open source</span></a>
              </div>
            </div>
            <div ref={window_} className={cn(s.hour, "dark")}><App /></div>
            <div aria-hidden className="h-[430px]" />
          </div>
        </section>
        <Sheet part />
        <Screens />
        <div className={s.rest}>
          <div className="pt-36 sm:pt-52"><Ask /></div>
          <div className="pt-20 sm:pt-28"><Questions /></div>
        </div>
      </main>
      <div className={cn(s.rest, s.end)}>
        <div data-night-edge className={s.dusk}><Dawn dusk className="size-full" /></div>
        <HomeFooter dusk={false} />
      </div>
    </>
  );
}
