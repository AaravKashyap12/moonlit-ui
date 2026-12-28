"use client";

import { Nav } from "@/site/nav";

/**
 * The site header for inner pages: the floating nav, plus room for it.
 * The nav floats over the page, so these pages share one safe inset under it:
 * anchors, find-in-page and keyboard focus all land at least 80 px down, clear
 * of the capsule (which ends at 64). Headings add only their own small margin.
 */
export function SiteHeader({ current }: { current?: "home" | "components" | "agents" }) {
  return (
    <>
      <style>{`html{scroll-padding-block-start:80px}`}</style>
      <Nav current={current} />
      <div aria-hidden className="h-16" />
    </>
  );
}
