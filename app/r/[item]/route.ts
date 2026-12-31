import { partById, parts } from "@/site/catalogue";
import { SITE_URL } from "@/site/config";
import { registryIndex, registryItem } from "@/site/registry";

/*
 * The shadcn registry: /r/registry.json lists every part and /r/<part>.json installs one. Written once, when
 * the site is built.
 */
export const dynamic = "force-static";

export function generateStaticParams() {
  return ["registry", ...parts.map((p) => p.id)].map((id) => ({ item: `${id}.json` }));
}

export async function GET(_: Request, { params }: { params: Promise<{ item: string }> }) {
  const id = (await params).item.replace(/\.json$/, "");
  // what asks here is a command line: it is told in its own language
  if (id !== "registry" && !partById[id]) return Response.json({ error: `There is no part called "${id}". They are all listed at ${SITE_URL}/r/registry.json` }, { status: 404 });
  return Response.json(id === "registry" ? await registryIndex() : await registryItem(partById[id]));
}
