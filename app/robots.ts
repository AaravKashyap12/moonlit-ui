import type { MetadataRoute } from "next";
import { SITE_URL } from "@/site/config";

/** The bare previews are for the site's own frames, not for search results. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/preview/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
