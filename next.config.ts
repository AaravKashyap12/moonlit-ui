import type { NextConfig } from "next";
import { version } from "./site/sheets";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_MOON: version() },
  serverExternalPackages: ["lightningcss"],
  turbopack: { rules: { "./registry/moonlit/*.css": { loaders: ["./tools/no-css.cjs"], as: "*.js" } } },
  redirects: async () => [
    // one page has one address, and it isn't the one the host gave it
    { source: "/:path*", has: [{ type: "host", value: "moonlit-ui.vercel.app" }], destination: "https://moonlit-ui.me/:path*", permanent: true },
    // the home page before this one, and the pictures that went with it
    ...["/winter", "/art/:old(boughs|moon-disc|moonlight|moonlight-small|snowfield|snowfield-bare|snowfield-small).avif"].map((source) => ({ source, destination: "/", permanent: true })),
  ],
  rewrites: async () => ({ beforeFiles: [
    // each part also comes as plain text, at its own address with .md on the end
    { source: "/components/:id.md", destination: "/part-doc/:id" },
    { source: "/preview/:id", has: [{ type: "query" as const, key: "state", value: "(?<state>[\\w-]+)" }], destination: "/preview/:id/:state" },
    // the catalogue is made ahead of time, unless its address has a question in it
    ...["q", "group", "view"].map((key) => ({ source: "/components", has: [{ type: "query" as const, key }], destination: "/found" })),
  ], afterFiles: [], fallback: [] }),
  // the drawings rarely change: keep them for a day, and refresh them behind the scenes for a month after
  headers: async () => [
    // a sheet's address changes whenever it does
    ...(process.env.NODE_ENV === "production" ? [{ source: "/moon/:version/:sheet", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }] : []),
    // what agents and the shadcn CLI read isn't for search results; a part's plain text says which page it is a copy of
    { source: "/:folder(r|prompt)/:file*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    // plain text for agents carries the address it was asked at, so it is made on request, once a day at most
    ...["/agents.md", "/llms.txt", "/llms-full.txt", "/prompt/:id", "/components/:id.md"].map((source) => ({ source, headers: [{ key: "Cache-Control", value: "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800" }] })),
    { source: "/:folder(art|logos)/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }] },
  ],
};

export default nextConfig;
