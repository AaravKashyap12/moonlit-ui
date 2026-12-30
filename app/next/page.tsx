import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { CopyLine } from "@/site/copy-line";
import { Nav } from "@/site/nav";
import { installCommand } from "@/site/prompt";
import { Day } from "@/site/next/day";
import { Wall } from "@/site/next/wall";
import styles from "@/site/next/next.module.css";

export const metadata: Metadata = { robots: { index: false } };

export default function Next() {
  return (
    <Day className="min-h-screen pb-40">
      <Nav current="home" />
      <main id="main">
        <div className={`${styles.words} relative z-[2] mx-auto flex h-[470px] max-w-[1320px] flex-col items-center justify-center px-6 pt-[96px] text-center`}>
          <h1 className="display text-[clamp(50px,5.7vw,92px)] leading-[0.99] lg:whitespace-nowrap">
            Small things, <br className="lg:hidden" />
            made <em className="font-editorial tracking-[-0.03em]">beautifully</em>.
          </h1>
          <p className="lede mt-5 text-foreground/75">
            React components you can use today. Every one is free and open source.
          </p>
          <div className="mt-7 flex items-center gap-3">
            <a href="/components" className={`${styles.lamp} group/cta inline-flex h-12 items-center gap-2.5 rounded-full pr-5 pl-6 text-[15px] font-medium whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid active:scale-[0.97]`}>
              Browse components
              <ArrowRight aria-hidden className="size-4 drift group-hover/cta:translate-x-0.5" />
            </a>
            <CopyLine value={installCommand("folio")} className="max-w-full max-sm:hidden [&>*]:h-12 [&>*]:rounded-full [&>*]:pr-4 [&>*]:pl-5" />
          </div>
        </div>
        <Wall />
      </main>
    </Day>
  );
}
