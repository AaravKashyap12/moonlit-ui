import { CatalogueBrowser, type CatalogueState } from "@/site/catalogue-browser";
import { SiteFooter } from "@/site/footer";
import { GROUPS, pageMeta } from "@/site/seo";
import { SiteHeader } from "@/site/shell";

/** The catalogue to a search engine: one page, however it is filtered. A group by itself has a page of its own, so that is `path` then. */
export const catalogueMeta = (path = "/components") =>
  pageMeta({
    title: "Free React components for shadcn",
    description: "Every part is live: try it on the page, then copy it into your project. Inputs, charts, tables, menus, AI chat and whole screens, free and open source.",
    path,
  });

const says = Object.fromEntries(Object.entries(GROUPS).map(([id, g]) => [id, g.say]));

/** The catalogue as a page: all of it, one group, or what somebody asked for. */
export function CataloguePage({ q = "", group = "all", view = "grid" }: Partial<CatalogueState>) {
  return (
    <>
      <SiteHeader />
      <main>
        <CatalogueBrowser initial={{ q, group, view }} says={says} />
      </main>
      <SiteFooter />
    </>
  );
}
