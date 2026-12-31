import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: { rules: { "./registry/moonlit/*.css": { loaders: ["./tools/no-css.cjs"], as: "*.js" } } },
  // each part also comes as plain text, at its own address with .md on the end
  rewrites: async () => ({ beforeFiles: [{ source: "/components/:id.md", destination: "/part-doc/:id" }], afterFiles: [], fallback: [] }),
  // the drawings rarely change: keep them for a day, and refresh them behind the scenes for a month after
  headers: async () => [
    { source: "/:folder(art|logos)/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }] },
  ],
};

export default nextConfig;
