import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { CatalogueBrowser } from "@/site/catalogue-browser";
import { partById, parts } from "@/site/catalogue";
import { GOES } from "@/site/goes";
import { lightById, lightGroupOf, lightGroups } from "@/site/light";
import { PartPage } from "@/site/part-page";
import { filesOf } from "@/site/registry";
import { alsoCalled, Facts, GROUPS, pageMeta, partMeta, wayFacts } from "@/site/seo";
import { SiteHeader } from "@/site/shell";
import { HomeFooter } from "@/site/home/footer";

/** A part's page, or a group's: no part is called what a group is (tools/check-parts.mjs sees to it). */
const groupById = Object.fromEntries(lightGroups.map((g) => [g.id, g]));

export function generateStaticParams() {
  return [...lightGroups, ...parts].map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (groupById[id]) return pageMeta({ title: GROUPS[id].title, description: `${GROUPS[id].say} Free and open source, for shadcn and Tailwind.`, path: `/components/${id}` });
  return partById[id] ? partMeta(partById[id]) : {};
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const part = partById[id];
  const group = groupById[id];
  if (!part && !group) {
    // the same address, typed with capitals
    const small = id.toLowerCase();
    if (small !== id && (partById[small] || groupById[small])) permanentRedirect(`/components/${small}`);
    notFound();
  }
  const home: [string, string] = ["Components", "/components"];
  if (group)
    return (
      <>
        <Facts of={wayFacts([home, [group.title, `/components/${id}`]])} />
        <SiteHeader current="components" />
        <main>
          <CatalogueBrowser initial={{ q: "", group: id, view: "grid" }} says={Object.fromEntries(Object.entries(GROUPS).map(([k, g]) => [k, g.say]))} />
        </main>
        <HomeFooter />
      </>
    );
  const { files } = await filesOf(part);
  const of = lightGroups.find((g) => g.title === lightGroupOf[id])!;
  return (
    <>
      <Facts of={wayFacts([home, [of.title, `/components/${of.id}`], [part.name, `/components/${id}`]])} />
      <SiteHeader current="components" />
      <main>
        <PartPage part={part} files={files} called={alsoCalled(part)} goes={GOES[id].map((g) => ({ id: g, name: lightById[g].name, purpose: lightById[g].purpose }))} />
      </main>
      <HomeFooter />
    </>
  );
}
