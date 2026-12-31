import type { Metadata } from "next";
import { SiteHeader } from "@/site/shell";
import { CatalogueBrowser } from "@/site/catalogue-browser";
import { HomeFooter } from "@/site/home/footer";
import { GROUPS, pageMeta } from "@/site/seo";

export const metadata: Metadata = pageMeta({
  title: "Free React components for shadcn",
  description: "Every part is live: try it on the page, then copy it into your project. Inputs, charts, tables, menus, AI chat and whole screens, free and open source.",
  path: "/components",
});

/** Every part, made when the site is built. Asked for with a word, a group or a list, it is app/found that answers (next.config.ts). */
export default function Components() {
  return (
    <>
      <SiteHeader current="components" />
      <main>
        <CatalogueBrowser initial={{ q: "", group: "all", view: "grid" }} says={Object.fromEntries(Object.entries(GROUPS).map(([k, g]) => [k, g.say]))} />
      </main>
      <HomeFooter />
    </>
  );
}
