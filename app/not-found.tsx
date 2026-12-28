import type { Metadata } from "next";
import { ArrowRight, Search } from "lucide-react";
import { SiteHeader } from "@/site/shell";
import { SearchButton } from "@/site/command-menu";
import { parts } from "@/site/catalogue";
import { LIBRARY_NAME } from "@/site/config";

export const metadata: Metadata = { title: `Page not found · ${LIBRARY_NAME}` };

const action =
  "flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-medium quiet active:scale-[0.97] motion-reduce:active:scale-100";

/** Every unknown address: say so plainly, then offer the two ways back in. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto flex min-h-[calc(100svh-64px)] w-full max-w-[560px] flex-col items-center justify-center px-6 pb-24 text-center">
        <p className="font-mono text-[12px] text-muted-foreground tabular-nums">404</p>
        <h1 className="mt-3 text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">There is nothing printed at this address.</h1>
        <p className="mt-4 max-w-[420px] text-[16px] leading-[25px] text-muted-foreground text-pretty">
          The link may be old, or the page may have moved. Every part is still in the catalogue, and search finds any of them by name.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <a href="/components" className={`${action} bg-foreground text-background hover:shadow-[0_6px_16px_-8px_rgb(0_0_0/0.4)]`}>
            All {parts.length} components
            <ArrowRight aria-hidden className="size-4" />
          </a>
          <SearchButton
            className={`${action} cursor-pointer text-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.28)] hover:bg-foreground/[0.04]`}
          >
            <Search aria-hidden className="size-4 text-muted-foreground" />
            Search components and pages
          </SearchButton>
        </div>
      </main>
    </>
  );
}
