import type { Metadata } from "next";
import { SiteHeader } from "@/site/shell";
import { CatalogueBrowser, type CatalogueState } from "@/site/catalogue-browser";
import { HomeFooter } from "@/site/home/footer";
import { LIBRARY_NAME } from "@/site/config";
import { partGroups } from "@/site/parts";

export const metadata: Metadata = { title: `Components · ${LIBRARY_NAME}` };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/**
 * The catalogue's query, group and view come from the URL here, on the server,
 * so a shared link, a reload or Back paints the right layout on its first frame
 * instead of the default grid followed by a swap.
 */
export default async function Components({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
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
        <CatalogueBrowser initial={initial} />
      </main>
      <HomeFooter />
    </>
  );
}
