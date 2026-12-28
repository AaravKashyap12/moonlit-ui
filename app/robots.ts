import type { MetadataRoute } from "next";
import { LAUNCHED, SITE_URL } from "@/site/config";

/** The bare previews are for the site's own frames, not for search results. */
export default function robots(): MetadataRoute.Robots {
  return LAUNCHED ? { rules: { userAgent: "*", allow: "/", disallow: "/preview/" }, sitemap: `${SITE_URL}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } };
}
