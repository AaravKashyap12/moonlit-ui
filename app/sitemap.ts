import type { MetadataRoute } from "next";
import { parts } from "@/site/catalogue";
import { SITE_URL } from "@/site/config";
import { lightGroups } from "@/site/light";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/components", "/installation", "/theming", "/agents", "/about", "/sponsor", ...lightGroups.map((g) => `/components/${g.id}`), ...parts.map((p) => `/components/${p.id}`)].map((path) => ({ url: SITE_URL + path }));
}
