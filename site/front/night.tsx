"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { App } from "./app";
import { Dawn } from "./dawn";
import s from "./front.module.css";

/** Dusk, and then the night with the app in it. The window comes up lit as the day was, and goes dark when it is well into view. */
export function Night({ children }: { children: React.ReactNode }) {
  const hour = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement, el = hour.current!;
    let was = true;
    const look = () => {
      const top = el.getBoundingClientRect().top;
      const dark = root.classList.contains("dark") || top < innerHeight * (was ? 0.68 : 0.6);
      if (dark === was) return;
      was = dark;
      // straight on the element: only its colours change, so nothing in it is drawn again by React
      el.classList.toggle("dark", dark);
      el.classList.toggle("light", !dark);
    };
    look();
    addEventListener("scroll", look, { passive: true });
    const mo = new MutationObserver(look);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => { removeEventListener("scroll", look); mo.disconnect(); };
  }, []);
  return (
    <>
      <div data-night-edge className={s.dusk}><Dawn dusk className="size-full" /></div>
      <section className={s.night}>
        <div className={s.scene}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/night.avif" width={2560} height={1312} alt="" loading="lazy" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/night.avif" width={2560} height={1312} alt="" loading="lazy" className={s.stars} />
        </div>
        <div className="mx-auto max-w-[1240px] px-4 sm:px-8">
          <div className={cn(s.words, "dark flex h-(--sill) max-w-[620px] flex-col pt-[176px] text-foreground max-md:pt-[72px]")}>{children}</div>
          <div ref={hour} className={cn(s.hour, "dark")}><App /></div>
        </div>
      </section>
    </>
  );
}
