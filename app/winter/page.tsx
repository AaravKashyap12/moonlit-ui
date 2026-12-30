import type { Metadata } from "next";
import { HeroFrame } from "@/site/hero/hero-frame";

/** The home page as it was until January 2027, kept as it stood. */
export const metadata: Metadata = { title: "Small things, made beautifully", robots: { index: false } };
export default function Winter() {
  return <HeroFrame />;
}
