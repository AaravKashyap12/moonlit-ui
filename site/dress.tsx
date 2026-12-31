"use client";

import { Dressed } from "@/site/demos/lazy-demo";

/** The page has brought the styles of these parts itself. */
export function Dress({ parts, children }: { parts: readonly string[]; children: React.ReactNode }) {
  return <Dressed value={new Set(parts)}>{children}</Dressed>;
}
