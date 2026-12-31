"use client";

import { useEffect } from "react";
import { Button, buttonVariants } from "@/registry/moonlit/button";
import { SiteHeader } from "@/site/shell";
import { ISSUES_URL } from "@/site/config";

/** A page that broke while it was open: what happened, one thing to try, and somewhere to say so. */
export default function Broken({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  const report = `${ISSUES_URL}/new?title=${encodeURIComponent("A page broke")}&body=${encodeURIComponent(`What I was doing:\n\n\nWhat it said: ${error.message}${error.digest ? ` (${error.digest})` : ""}`)}`;
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto flex min-h-[calc(100svh-64px)] w-full max-w-[520px] flex-col justify-center px-6 pb-24">
        <h1 className="text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">This page broke, and it’s our fault.</h1>
        <p className="mt-4 text-[16px] leading-[25px] text-pretty text-muted-foreground">Trying again often helps. If it breaks again, a line about what you were doing is enough for us to find it.</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button onClick={reset}>Try again</Button>
          {ISSUES_URL && (
            <a href={report} className={buttonVariants({ variant: "secondary" })}>
              Tell us on GitHub
            </a>
          )}
          <a href="/components" className="px-2 text-[14px] text-muted-foreground underline decoration-foreground/30 underline-offset-4 hover:text-foreground">
            All components
          </a>
        </div>
      </main>
    </>
  );
}
