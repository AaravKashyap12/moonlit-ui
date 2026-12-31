import type { Metadata } from "next";
import { pageMeta } from "@/site/seo";
import { ThemingGuide } from "@/site/guides";
import { HomeFooter } from "@/site/home/footer";
import { SiteHeader } from "@/site/shell";

export const metadata: Metadata = pageMeta({ title: "Themes, dark mode and motion", description: "The variables every Moonlit UI part reads, four themes to try and copy, dark mode and motion.", path: "/theming" });

export default function Page() {
  return (
    <>
      <SiteHeader current="components" />
      <main>
        <ThemingGuide />
      </main>
      <HomeFooter />
    </>
  );
}
