import type { Metadata } from "next";
import { Dress } from "@/site/dress";
import { HeroFrame } from "@/site/hero/hero-frame";
import { sheet } from "@/site/moon";

/** The home page as it was until January 2027, kept as it stood. */
export const metadata: Metadata = { title: "Small things, made beautifully", robots: { index: false } };
export default function Winter() {
  return (
    <>
      <link rel="stylesheet" href={sheet("winter")} precedence="moon" />
      <Dress parts={["small-things"]}>
        <HeroFrame />
      </Dress>
    </>
  );
}
