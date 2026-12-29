import type { MetadataRoute } from "next";
import { parts } from "@/site/catalogue";
import { SITE_URL } from "@/site/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/components", "/installation", "/theming", "/agents", ...parts.map((p) => `/components/${p.id}`)].map((path) => ({ url: SITE_URL + path }));
}
