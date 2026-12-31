import type { Metadata } from "next";
import { SiteHeader } from "@/site/shell";
import { CatalogueBrowser, type CatalogueState } from "@/site/catalogue-browser";
import { HomeFooter } from "@/site/home/footer";
import { partGroups } from "@/site/parts";
import { GROUPS, pageMeta } from "@/site/seo";

/** The catalogue already filtered: /components with a question in its address comes here (next.config.ts). Without one it is made ahead of time. */
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** However it is filtered, it is one page to a search engine; a group chosen by itself has a page of its own. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }): Promise<Metadata> {
  const group = one((await searchParams).group);
  return pageMeta({
    title: "Free React components for shadcn",
    description: "Every part is live: try it on the page, then copy it into your project. Inputs, charts, tables, menus, AI chat and whole screens, free and open source.",
    path: group && GROUPS[group] ? `/components/${group}` : "/components",
  });
}

/**
 * The catalogue's query, group and view come from the URL here, on the server,
 * so a shared link, a reload or Back paints the right layout on its first frame
 * instead of the default grid followed by a swap.
 */
export default async function Found({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const group = one(sp.group);
  const initial: CatalogueState = {
    q: (one(sp.q) ?? "").slice(0, 80),
    group: group && partGroups.some((g) => g.id === group) ? group : "all",
    view: one(sp.view) === "list" ? "list" : "grid",
  };
  return (
    <>
      <SiteHeader current="components" />
      <main>
        <CatalogueBrowser initial={initial} says={Object.fromEntries(Object.entries(GROUPS).map(([k, g]) => [k, g.say]))} />
      </main>
      <HomeFooter />
    </>
  );
}
