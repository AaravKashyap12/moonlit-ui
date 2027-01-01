import { CataloguePage, catalogueMeta } from "@/site/catalogue-page";
import { GROUPS } from "@/site/seo";

/** The catalogue already filtered: /components with a question in its address comes here (next.config.ts). Without one it is made ahead of time. */
type Asked = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
const groupIn = (v: string | string[] | undefined) => (typeof v === "string" && Object.hasOwn(GROUPS, v) ? v : undefined);

export async function generateMetadata({ searchParams }: Asked) {
  const group = groupIn((await searchParams).group);
  return catalogueMeta(group && `/components/${group}`);
}

/**
 * The catalogue's query, group and view come from the URL here, on the server,
 * so a shared link, a reload or Back paints the right layout on its first frame
 * instead of the default grid followed by a swap.
 */
export default async function Found({ searchParams }: Asked) {
  const { q, group, view } = await searchParams;
  return <CataloguePage q={one(q)?.slice(0, 80)} group={groupIn(group)} view={view === "list" ? "list" : "grid"} />;
}
