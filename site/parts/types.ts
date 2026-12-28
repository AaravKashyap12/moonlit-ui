import type { Part } from "@/site/catalogue";

/** A part's catalogue metadata. Server-safe: no React, so pages and agents.md can read it. */
export type PartMeta = Omit<Part, "no">;
