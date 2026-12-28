import { partById, parts } from "@/site/catalogue";
import { registryIndex, registryItem } from "@/site/registry";

/*
 * The shadcn registry: /r/registry.json lists every part and /r/<part>.json installs one. Written once, when
 * the site is built.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ["registry", ...parts.map((p) => p.id)].map((id) => ({ item: `${id}.json` }));
}

export async function GET(_: Request, { params }: { params: Promise<{ item: string }> }) {
  const id = (await params).item.replace(/\.json$/, "");
  return Response.json(id === "registry" ? await registryIndex() : await registryItem(partById[id]));
}
